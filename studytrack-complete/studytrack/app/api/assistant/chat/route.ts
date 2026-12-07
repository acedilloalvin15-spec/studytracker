import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { answerQuestionDetailed, type ReviewerInput, type TaughtAnswer } from '@/lib/assistant/engine'
import type { ChatTurn } from '@/lib/assistant/ai'
import type { ReviewerContent } from '@/lib/types'

export const runtime = 'nodejs'

const MAX_MESSAGE_CHARS = 1000
const UUID = /^[0-9a-f-]{36}$/i

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status })
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return fail('Please log in first.', 401)

  let body: { message?: unknown; reviewerId?: unknown }
  try {
    body = await request.json()
  } catch {
    return fail('Could not read your message. Please try again.')
  }

  const message = typeof body.message === 'string' ? body.message.trim() : ''
  if (!message) return fail('Please type a question first.')
  if (message.length > MAX_MESSAGE_CHARS) return fail(`Please keep your message under ${MAX_MESSAGE_CHARS} characters.`)

  const reviewerId = typeof body.reviewerId === 'string' && UUID.test(body.reviewerId) ? body.reviewerId : null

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
  const result = await answerQuestionDetailed(message, reviewer, taught, history, personal)

  if (!result.answered && !reviewer) {
    const { error: unansweredError } = await supabase
      .from('assistant_unanswered')
      .insert({ question: message.slice(0, 200) })
    if (unansweredError) console.error('Could not record unanswered assistant question:', unansweredError.message)
  }

  const { data: saved, error } = await supabase
    .from('assistant_messages')
    .insert([
      { user_id: user.id, role: 'user', content: message, reviewer_id: reviewerId },
      { user_id: user.id, role: 'assistant', content: result.reply.slice(0, 4000), reviewer_id: reviewerId },
    ])
    .select('id, role, content, feedback, created_at')

  if (error || !saved) return NextResponse.json({ reply: { role: 'assistant', content: result.reply } })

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
