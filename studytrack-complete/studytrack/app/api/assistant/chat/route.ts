import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { answerFromSource, answerQuestionDetailed, isReviewerRequest, type ReviewerInput, type TaughtAnswer } from '@/lib/assistant/engine'
import { askAboutAttachment, assistantConfigured, type ChatTurn } from '@/lib/assistant/ai'
import type { ReviewerContent } from '@/lib/types'
import { extractTextFromFile } from '@/lib/reviewer-extract'
import { generateReviewer, ReviewerError } from '@/lib/reviewer-generator'
import { verifyContent } from '@/lib/reviewer-verify'

export const runtime = 'nodejs'
export const maxDuration = 60

const MAX_MESSAGE_CHARS = 1000
const MAX_FILE_BYTES = 4 * 1024 * 1024
const MAX_EXTRACTED_CHARS = 250_000
const MAX_REPLY_CHARS = 3900
const REPLY_TRUNCATION_NOTICE = '\n\n[Some reviewer sections were omitted to fit the chat limit.]'
const UUID = /^[0-9a-f-]{36}$/i

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status })
}

function parseReviewerContent(text: string): ReviewerContent | null {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) return null

  try {
    const value: unknown = JSON.parse(text.slice(start, end + 1))
    if (!value || typeof value !== 'object') return null
    const record = value as Record<string, unknown>
    const key_terms = Array.isArray(record.key_terms)
      ? record.key_terms.flatMap((item) => {
          if (!item || typeof item !== 'object') return []
          const term = (item as Record<string, unknown>).term
          const definition = (item as Record<string, unknown>).definition
          return typeof term === 'string' && typeof definition === 'string' ? [{ term, definition }] : []
        })
      : []
    const flashcards = Array.isArray(record.flashcards)
      ? record.flashcards.flatMap((item) => {
          if (!item || typeof item !== 'object') return []
          const question = (item as Record<string, unknown>).question
          const answer = (item as Record<string, unknown>).answer
          return typeof question === 'string' && typeof answer === 'string' ? [{ question, answer }] : []
        })
      : []
    const quiz = Array.isArray(record.quiz)
      ? record.quiz.flatMap((item) => {
          if (!item || typeof item !== 'object') return []
          const question = (item as Record<string, unknown>).question
          const options = (item as Record<string, unknown>).options
          const answer_index = (item as Record<string, unknown>).answer_index
          const explanation = (item as Record<string, unknown>).explanation
          return typeof question === 'string' &&
            Array.isArray(options) &&
            options.every((option) => typeof option === 'string') &&
            typeof answer_index === 'number' &&
            typeof explanation === 'string'
            ? [{ question, options, answer_index, explanation }]
            : []
        })
      : []

    return {
      summary: typeof record.summary === 'string' ? record.summary : '',
      key_terms,
      flashcards,
      quiz,
    }
  } catch {
    return null
  }
}

function hasReviewerContent(content: ReviewerContent) {
  return Boolean(content.summary || content.key_terms.length || content.flashcards.length || content.quiz.length)
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return fail('Please log in first.', 401)

  let messageValue: unknown
  let reviewerIdValue: unknown
  let file: File | null = null
  try {
    if (request.headers.get('content-type')?.includes('multipart/form-data')) {
      const form = await request.formData()
      messageValue = form.get('message')
      reviewerIdValue = form.get('reviewerId')
      const uploaded = form.get('file')
      if (uploaded instanceof File && uploaded.size > 0) file = uploaded
    } else {
      const body: { message?: unknown; reviewerId?: unknown } = await request.json()
      messageValue = body.message
      reviewerIdValue = body.reviewerId
    }
  } catch {
    return fail('Could not read your message. Please try again.')
  }

  const message = typeof messageValue === 'string' ? messageValue.trim() : ''
  if (!message && !file) return fail('Please type a question or attach a file first.')
  if (message.length > MAX_MESSAGE_CHARS) return fail(`Please keep your message under ${MAX_MESSAGE_CHARS} characters.`)

  const reviewerId = typeof reviewerIdValue === 'string' && UUID.test(reviewerIdValue) ? reviewerIdValue : null
  let sourceText = ''
  let sourceName = ''
  if (file) {
    if (file.size > MAX_FILE_BYTES) return fail('That file is too big. Please use a file under 4 MB.')
    const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
    if (!['pdf', 'docx', 'txt', 'md'].includes(extension)) {
      return fail('Please attach a PDF, Word (.docx), or text (.txt/.md) file.')
    }
    try {
      sourceText = await extractTextFromFile(new Uint8Array(await file.arrayBuffer()), extension)
    } catch (error) {
      console.error('Could not extract assistant attachment text:', error)
      return fail('I could not read that file. Try another PDF, Word, or text file.')
    }
    sourceName = file.name.replace(/[\r\n]/g, ' ').slice(0, 160)
    if (!sourceText.trim()) {
      return NextResponse.json(
        { error: 'No readable text was found. Scanned PDFs and images cannot be read; use a text-based PDF or paste the text.' },
        { status: 422 },
      )
    }
    if (sourceText.length > MAX_EXTRACTED_CHARS) {
      return NextResponse.json({ error: 'That file contains too much text to review at once. Please use a shorter file.' }, { status: 422 })
    }
  }

  // Row Level Security makes sure only this student's reviewers are returned.
  let reviewer: ReviewerInput | null = null
  if (reviewerId) {
    const { data } = await supabase.from('reviewers').select('title, content').eq('id', reviewerId).maybeSingle()
    if (data) reviewer = { title: data.title as string, content: data.content as ReviewerContent }
  }

  const [
    { data: knowledge, error: knowledgeError },
    { data: personalTeachings, error: teachingsError },
    { data: recentMessages, error: historyError },
  ] = await Promise.all([
    supabase.from('assistant_knowledge').select('keywords, answer'),
    supabase
      .from('assistant_teachings')
      .select('keywords, answer')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('assistant_messages')
      .select('role, content')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10),
  ])
  if (knowledgeError) console.error('Could not load assistant knowledge:', knowledgeError.message)
  if (teachingsError) console.error('Could not load personal assistant teachings:', teachingsError.message)
  if (historyError) console.error('Could not load assistant conversation history:', historyError.message)

  const taught: TaughtAnswer[] = (knowledge ?? []).map((entry) => ({
    keywords: entry.keywords,
    answer: entry.answer,
  }))
  const history: ChatTurn[] = (recentMessages ?? [])
    .reverse()
    .flatMap((entry) =>
      entry.role === 'user' || entry.role === 'assistant' ? [{ role: entry.role, content: entry.content }] : [],
    )
  const personal: TaughtAnswer[] = (personalTeachings ?? []).map((entry) => ({
    keywords: entry.keywords,
    answer: entry.answer,
  }))
  let reply: string
  let answered = true
  if (file && isReviewerRequest(message)) {
    try {
      let verifiedContent: ReviewerContent | null = null
      if (assistantConfigured()) {
        try {
          const generated = await askAboutAttachment(message, sourceName, sourceText, true)
          const parsed = parseReviewerContent(generated)
          if (parsed) {
            const verified = verifyContent(parsed, sourceText).content
            if (hasReviewerContent(verified)) verifiedContent = verified
          }
        } catch (error) {
          console.error('Could not generate an AI reviewer from the attachment:', error)
        }
      }

      if (!verifiedContent) {
        const made = generateReviewer(sourceText, {
          questionCount: 5,
          fallbackTitle: sourceName.replace(/\.[^.]+$/, ''),
        })
        verifiedContent = verifyContent(made.content, sourceText).content
      }

      const verified = verifiedContent
      const quizItems = verified.quiz.map((item, index) => {
        const options = item.options.map((option, optionIndex) => `${String.fromCharCode(65 + optionIndex)}. ${option}`).join('\n')
        return `${index + 1}. ${item.question}\n${options}\nAnswer: ${String.fromCharCode(65 + item.answer_index)}. ${item.options[item.answer_index]}${item.explanation ? `\n${item.explanation}` : ''}`
      })
      const reviewerTitle = sourceName.replace(/\.[^.]+$/, '') || 'Study reviewer'
      const prefix = `Reviewer: ${reviewerTitle}\nSource: ${sourceName} (answers checked against the extracted file text)`
      const sections: Array<{ heading: string; items: string[] }> = [
        { heading: 'Summary', items: verified.summary ? [verified.summary] : [] },
        { heading: 'Key terms', items: verified.key_terms.map((term) => `- ${term.term}: ${term.definition}`) },
        { heading: 'Flashcards', items: verified.flashcards.map((card) => `Q: ${card.question}\nA: ${card.answer}`) },
        { heading: 'Practice quiz', items: quizItems },
      ]
      reply = prefix
      let omitted = false
      for (const section of sections) {
        let headingAdded = false
        for (const item of section.items) {
          const next = `${reply}${headingAdded ? '\n\n' : '\n\n'}${headingAdded ? '' : `${section.heading}\n`}${item}`
          if (next.length + REPLY_TRUNCATION_NOTICE.length > MAX_REPLY_CHARS) {
            omitted = true
            break
          }
          reply = next
          headingAdded = true
        }
        if (section.items.length && !headingAdded) omitted = true
      }
      if (omitted) reply += REPLY_TRUNCATION_NOTICE
      if (!verified.summary && !verified.key_terms.length && !verified.flashcards.length && !verified.quiz.length) {
        reply = `I read "${sourceName}", but couldn't verify enough key points to make a reliable reviewer. Try a clearer, text-based file or paste the relevant notes.`
      }
    } catch (error) {
      if (!(error instanceof ReviewerError)) console.error('Could not generate an assistant reviewer:', error)
      return NextResponse.json(
        { error: 'There is not enough readable material to make a reliable reviewer. Try a longer text-based file.' },
        { status: 422 },
      )
    }
  } else if (file) {
    if (assistantConfigured()) {
      try {
        reply = await askAboutAttachment(message, sourceName, sourceText)
      } catch (error) {
        console.error('Could not answer from the assistant attachment:', error)
        reply = answerFromSource(message, sourceText, sourceName)
      }
    } else {
      reply = answerFromSource(message, sourceText, sourceName)
    }
  } else {
    const result = await answerQuestionDetailed(message, reviewer, taught, history, personal)
    reply = result.reply
    answered = result.answered
  }

  if (!answered && !reviewer) {
    const { error: unansweredError } = await supabase
      .from('assistant_unanswered')
      .insert({ question: message.slice(0, 200) })
    if (unansweredError) console.error('Could not record unanswered assistant question:', unansweredError.message)
  }

  const savedUserMessage = file ? `${message}\n[Attached file: ${sourceName}]`.trim() : message
  const { data: saved, error } = await supabase
    .from('assistant_messages')
    .insert([
      { user_id: user.id, role: 'user', content: savedUserMessage.slice(0, 4000), reviewer_id: reviewerId },
      { user_id: user.id, role: 'assistant', content: reply.slice(0, 4000), reviewer_id: reviewerId },
    ])
    .select('id, role, content, feedback, created_at')

  if (error || !saved) return NextResponse.json({ reply: { role: 'assistant', content: reply } })

  return NextResponse.json({ reply: saved.find((m) => m.role === 'assistant') })
}

/** Clears this student's assistant chat. Only their own rows are removed. */
export async function DELETE() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return fail('Please log in first.', 401)

  const { error } = await supabase.from('assistant_messages').delete().eq('user_id', user.id)
  if (error) return fail('Could not clear the chat. Please try again.', 500)
  return NextResponse.json({ ok: true })
}
