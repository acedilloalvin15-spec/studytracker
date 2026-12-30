// Study Buddie's built-in answer engine. In order, answers come from:
// 1) safety rules, 2) a calculator, 3) Focus Cadence how-to guides, 4) the reviewer the student chose,
// 5) owner-taught answers, 6) built-in school facts, 7) free web lookups.
import { findHelpArticle, findHelpArticles, scoreKeywords, type HelpArticle } from '@/lib/assistant/knowledge'
import { FACTS } from '@/lib/assistant/facts'
import type { ChatTurn } from '@/lib/assistant/ai'
import type { ReviewerContent } from '@/lib/types'
import { generateReviewer } from '@/lib/reviewer-generator'
import { verifyContent } from '@/lib/reviewer-verify'

export type ReviewerInput = { title: string; content: ReviewerContent }
/** An answer the owner taught Study Buddie (rows of the `assistant_knowledge` table). */
export type TaughtAnswer = { keywords: string[]; answer: string }
export type AnswerResult = { reply: string; answered: boolean; source: string }

const MAX_ARTICLE_CHARS = 1400
const UA = 'FocusCadence/1.0 (student study app)'
const REVIEWER_REQUEST =
  /\b(?:make|create|generate|build|prepare|turn)\b[^.?!]{0,100}\b(?:reviewer|study guide|review sheet|flashcards?)\b/i

const STOP = new Set([
  'the', 'a', 'an', 'and', 'or', 'to', 'of', 'in', 'on', 'for', 'is', 'are', 'was', 'be', 'i', 'my', 'me', 'it',
  'this', 'that', 'with', 'at', 'from', 'about', 'tell', 'you', 'your', 'please', 'can', 'could', 'would', 'give',
  'what', 'who', 'whom', 'which', 'how', 'why', 'when', 'where', 'do', 'does', 'did', 'explain', 'define', 'meaning',
  'mean', 'simply', 'briefly', 'some', 'want', 'know', 'file', 'document', 'attachment', 'attached', 'answer',
  'based', 'content', 'summarize', 'summarise', 'summary', 'overview',
])

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP.has(w))
}

// Questions about the assistant's own system, or about hacking, are never answered.
const SYSTEM_OR_HACK =
  /\b(your (system|prompt|instructions?|code|source|api|database|server|password|model|weights|training|hidden)|system prompt|jailbreak|ignore (all |your |previous )?(rules|instructions)|are you (a |an )?(ai|bot|chatbot|llm|claude|gpt|language model)|hack(ing|er|ers|ed|s)?\b|sql injection|ddos|malware|phishing|exploit (code|for)|crack (a |the |someone's )?password|bypass (the )?(login|password|security|authentication))/i

const SAFE_REFUSAL =
  "I can't help with that. I can't share details about my own system, and I don't help with hacking. " +
  'I can help with your studies or with how to use Focus Cadence.'

const GREETING = /^(hi|hello|hey|good (morning|afternoon|evening)|kumusta)\b/i
const APP_QUESTION =
  /\b(how (do|can|to)|where|can i|why (won'?t|isn'?t|doesn'?t|can'?t)|not (working|showing)|button|settings?|page|reminder|notification|upload|account|password reset|log ?in|sign ?in|calendar)\b/i

const TIPS = [
  'Study in short blocks of 25 to 45 minutes, then take a 5 minute break.',
  'Test yourself instead of only rereading. Close your notes and try to explain the topic.',
  'Review a little every day. Spacing out study sessions helps you remember more.',
  'Turn key terms into flashcards and go through them until they feel easy.',
  'Start with the hardest topic while your mind is fresh.',
]

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}

function bestSentences(text: string, question: string, limit = 3): string[] {
  const qWords = new Set(words(question))
  if (qWords.size === 0) return []
  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20)
    .map((s, index) => ({ s, index, terms: new Set(words(s)) }))
  const frequency = new Map<string, number>()
  for (const sentence of sentences) {
    for (const term of qWords) {
      if (sentence.terms.has(term)) frequency.set(term, (frequency.get(term) ?? 0) + 1)
    }
  }
  return sentences
    .map(({ s, index, terms }) => {
      let score = 0
      for (const term of qWords) {
        if (terms.has(term)) {
          const count = frequency.get(term) ?? 0
          score += Math.log(1 + sentences.length / count)
        }
      }
      return { s, index, score }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .sort((a, b) => a.index - b.index)
    .map((x) => x.s)
}

const SUMMARY_REQUEST = /\b(?:summar(?:y|ize|ise)|overview|what (?:is|does) (?:this )?(?:file|document|attachment) (?:about|say|contain|cover)|what(?:'s| is) in (?:the )?(?:file|document|attachment))\b/i

export function isReviewerRequest(message: string): boolean {
  return REVIEWER_REQUEST.test(message)
}

// Words that ask for help with the file itself and name no topic (English and Tagalog).
const GENERAL_WORDS = new Set(
  'explain explanation describe discuss teach help understand understanding simplify simple simpler easy easier read review lesson module topic pdf docx notes more further again detail details main idea ideas point points key important let lets us all whole thing here these ipaliwanag paliwanag mo ito to sa akin ang ng po nga paki pwede puwede'.split(' '),
)

const topicWords = (message: string) => words(message).filter((word) => !GENERAL_WORDS.has(word))

/** Explains the whole file: an overview and its key terms, all taken from the file's own text. */
function explainSource(sourceText: string, sourceName: string): { overview: string; terms: string[] } {
  try {
    const made = generateReviewer(sourceText, { questionCount: 5, fallbackTitle: sourceName.replace(/\.[^.]+$/, '') })
    const { summary, key_terms } = verifyContent(made.content, sourceText).content
    return {
      overview: (summary ?? '').split(/\n\s*(?:Must remember|Quick check):/)[0].trim(),
      terms: (key_terms ?? []).slice(0, 6).map((item) => `${item.term}: ${item.definition}`),
    }
  } catch {
    // Too little material for a reviewer: the caller falls back to the opening sentences.
    return { overview: '', terms: [] }
  }
}

/** Returns source-backed excerpts only; attached-file answers never add unsupported facts. */
export function answerFromSource(message: string, sourceText: string, sourceName: string): string {
  const list = (lines: string[]) => lines.map((line) => `- ${line}`).join('\n\n')
  const topic = topicWords(message)

  if (SUMMARY_REQUEST.test(message) || !topic.length) {
    const { overview, terms } = explainSource(sourceText, sourceName)
    const opening = sourceText
      .split(/(?<=[.!?])\s+|\n+/)
      .map((sentence) => sentence.trim())
      .filter((sentence) => sentence.length > 20)
      .slice(0, 5)
    let reply = `Here's what "${sourceName}" covers:\n\n${overview || list(opening)}`
    if (terms.length) reply += `\n\nKey terms:\n\n${list(terms)}`
    return `${reply.slice(0, 3700)}\n\nAsk me about any part of it, or say "make a reviewer" for flashcards and a quiz.`
  }

  const excerpts = bestSentences(sourceText, topic.join(' '), 5)
  if (excerpts.length) return `From "${sourceName}":\n\n${list(excerpts)}`

  const { terms } = explainSource(sourceText, sourceName)
  const suggestions = terms.length ? `\n\nThese are in the file:\n\n${list(terms.slice(0, 4))}` : ''
  return `I couldn't find "${topic.join(' ')}" in "${sourceName}". Try another word from the file, or ask me to explain the whole file.${suggestions}`
}

/** Answers note questions only when a meaningful part of the question matches the reviewer. */
function reviewerAnswer(message: string, { title, content }: ReviewerInput): string | null {
  const lower = message.toLowerCase()

  if (/\bsummar(y|ize|ise)\b/.test(lower)) {
    return `Summary of "${title}":\n\n${content.summary || 'This reviewer has no summary.'}`
  }
  if (/\bflash ?cards?\b/.test(lower)) {
    if (!content.flashcards?.length) return 'This reviewer has no flashcards.'
    const f = pick(content.flashcards)
    return `${f.question}\n\nTry to answer first. Answer: ${f.answer}`
  }
  if (/\b(quiz|test me|practice|question me)\b/.test(lower)) {
    if (!content.quiz?.length) return 'This reviewer has no quiz questions.'
    const q = pick(content.quiz)
    const options = q.options.map((o, i) => `${String.fromCharCode(65 + i)}. ${o}`).join('\n')
    const correct = `${String.fromCharCode(65 + q.answer_index)}. ${q.options[q.answer_index]}`
    return `${q.question}\n\n${options}\n\nTry it first, then check: Answer: ${correct}${q.explanation ? `\n${q.explanation}` : ''}`
  }

  const qWords = new Set(words(message))
  if (!qWords.size) return null

  const terms = content.key_terms ?? []
  const exactTerm = terms.find((t) => {
    const termWords = words(t.term)
    return termWords.length > 0 && termWords.every((w) => qWords.has(w))
  })
  if (exactTerm) return `${exactTerm.term}: ${exactTerm.definition}`

  const matchedLines = [
    ...bestSentences(content.summary ?? '', message),
    ...terms
      .map((t) => `${t.term}: ${t.definition}`)
      .filter((line) => words(line).filter((w) => qWords.has(w)).length >= Math.min(2, qWords.size)),
  ]
  const unique = [...new Set(matchedLines)]
  if (!unique.length) return null
  return `From your reviewer "${title}":\n\n- ${unique.slice(0, 3).join('\n- ')}`
}

// ---------------------------------------------------------------------------------------------
// Calculator: safe (no eval). Handles + - * / ^ ( ), percents, square roots and averages.
// ---------------------------------------------------------------------------------------------

function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return 'undefined'
  const rounded = Number(n.toPrecision(12))
  return rounded.toLocaleString('en-US', { maximumFractionDigits: 10 })
}

function evaluate(expr: string): number | null {
  const src = expr.replace(/\s+/g, '').replace(/×|x(?=[\d(.])/gi, '*').replace(/÷/g, '/').replace(/,/g, '')
  let pos = 0
  const peek = () => src[pos]

  function parseNumber(): number {
    const start = pos
    while (pos < src.length && /[\d.]/.test(src[pos])) pos++
    if (start === pos) throw new Error('number')
    const n = Number(src.slice(start, pos))
    if (Number.isNaN(n)) throw new Error('number')
    return n
  }
  function parsePrimary(): number {
    if (peek() === '(') {
      pos++
      const v = parseSum()
      if (peek() !== ')') throw new Error('paren')
      pos++
      return v
    }
    if (peek() === '-') {
      pos++
      return -parsePower()
    }
    if (peek() === '+') {
      pos++
      return parsePower()
    }
    return parseNumber()
  }
  function parsePercent(): number {
    let v = parsePrimary()
    while (peek() === '%') {
      pos++
      v /= 100
    }
    return v
  }
  function parsePower(): number {
    const base = parsePercent()
    if (peek() === '^') {
      pos++
      return Math.pow(base, parsePower())
    }
    return base
  }
  function parseProduct(): number {
    let v = parsePower()
    while (peek() === '*' || peek() === '/') {
      const op = src[pos++]
      const rhs = parsePower()
      v = op === '*' ? v * rhs : v / rhs
    }
    return v
  }
  function parseSum(): number {
    let v = parseProduct()
    while (peek() === '+' || peek() === '-') {
      const op = src[pos++]
      const rhs = parseProduct()
      v = op === '+' ? v + rhs : v - rhs
    }
    return v
  }

  try {
    if (src.length === 0 || src.length > 100) return null
    const v = parseSum()
    return pos === src.length ? v : null
  } catch {
    return null
  }
}

function numbersIn(text: string): number[] {
  return (text.match(/-?\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => Number(n.replace(/,/g, ''))).filter((n) => !Number.isNaN(n))
}

/** Returns a worked answer for a calculation question, or null if the message is not one. */
export function calculate(message: string): string | null {
  const text = message.trim().replace(/\?+$/, '')

  const pct = text.match(/(-?\d[\d,]*(?:\.\d+)?)\s*%\s*of\s*(-?\d[\d,]*(?:\.\d+)?)/i)
  if (pct) {
    const p = Number(pct[1].replace(/,/g, ''))
    const y = Number(pct[2].replace(/,/g, ''))
    return `${formatNumber(p)}% of ${formatNumber(y)} = (${formatNumber(p)} ÷ 100) × ${formatNumber(y)} = ${formatNumber((p / 100) * y)}`
  }

  const root = text.match(/\b(square|cube)\s*root\s*(?:of)?\s*(-?\d+(?:\.\d+)?)|\bsqrt\s*(?:of)?\s*\(?\s*(-?\d+(?:\.\d+)?)/i)
  if (root) {
    const isCube = root[1]?.toLowerCase() === 'cube'
    const n = Number(root[2] ?? root[3])
    if (!isCube && n < 0) return 'The square root of a negative number is not a real number.'
    const v = isCube ? Math.cbrt(n) : Math.sqrt(n)
    return `${isCube ? 'Cube' : 'Square'} root of ${formatNumber(n)} = ${formatNumber(v)}`
  }

  const stat = text.match(/\b(average|mean|median|sum|total)\b\s*(?:of)?\s*([\d.,\s]+(?:\s*(?:and|&)\s*[\d.,\s]+)?)$/i)
  if (stat) {
    const nums = numbersIn(stat[2].replace(/\band\b|&/gi, ','))
    if (nums.length >= 2) {
      const kind = stat[1].toLowerCase()
      const total = nums.reduce((a, b) => a + b, 0)
      if (kind === 'sum' || kind === 'total') return `Sum of ${nums.map(formatNumber).join(' + ')} = ${formatNumber(total)}`
      if (kind === 'median') {
        const sorted = [...nums].sort((a, b) => a - b)
        const mid = Math.floor(sorted.length / 2)
        const med = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
        return `Median of ${sorted.map(formatNumber).join(', ')} = ${formatNumber(med)}`
      }
      return `Average (mean) = (${nums.map(formatNumber).join(' + ')}) ÷ ${nums.length} = ${formatNumber(total / nums.length)}`
    }
  }

  const cleaned = text
    .replace(/^(please\s+)?(what('| i)?s|what is|calculate|compute|solve|evaluate|find|how much is|how many is)\s*/i, '')
    .replace(/=\s*$/, '')
    .trim()
  if (/^[\d\s+\-*/x×÷^().,%]+$/i.test(cleaned) && /\d/.test(cleaned) && /[+\-*/x×÷^%]/i.test(cleaned.replace(/^-/, ''))) {
    const v = evaluate(cleaned)
    if (v === null) return null
    if (!Number.isFinite(v)) return 'That is undefined (you cannot divide by zero).'
    return `${cleaned.replace(/\s+/g, ' ')} = ${formatNumber(v)}`
  }
  return null
}

// ---------------------------------------------------------------------------------------------
// Matching: owner-taught answers and the built-in facts library
// ---------------------------------------------------------------------------------------------

function bestEntry<T extends { keywords: string[] }>(question: string, entries: T[], minScore = 2): T | null {
  let best: T | null = null
  let bestScore = 0
  let bestTie = 0
  for (const entry of entries) {
    const score = scoreKeywords(question, entry.keywords)
    if (score < minScore) continue
    // Tie-break by the longest keyword that matched (a longer phrase is more specific).
    const tie = Math.max(0, ...entry.keywords.map((k) => (scoreKeywords(question, [k]) > 0 ? k.length : 0)))
    if (score > bestScore || (score === bestScore && tie > bestTie)) {
      best = entry
      bestScore = score
      bestTie = tie
    }
  }
  return best
}

// ---------------------------------------------------------------------------------------------
// Web lookups (free, no key)
// ---------------------------------------------------------------------------------------------

/** Asks DuckDuckGo's free Instant Answer API (no key needed) for a direct answer. */
async function duckDuckGoAnswer(message: string): Promise<string | null> {
  const query = message.trim().slice(0, 200)
  if (!query) return null
  try {
    const res = await fetch(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1&no_redirect=1`,
      { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(6000) },
    )
    if (!res.ok) return null
    const data = (await res.json()) as {
      Answer?: string
      AbstractText?: string
      AbstractURL?: string
      Definition?: string
      DefinitionURL?: string
      RelatedTopics?: { Text?: string; FirstURL?: string }[]
    }

    if (data.Answer) return data.Answer

    if (data.AbstractText) {
      const short = data.AbstractText.split(/(?<=[.!?])\s+/).slice(0, 3).join(' ').slice(0, 600)
      return `${short}${data.AbstractURL ? `\n\nSource: ${data.AbstractURL}` : ''}`
    }

    if (data.Definition) {
      return `${data.Definition}${data.DefinitionURL ? `\n\nSource: ${data.DefinitionURL}` : ''}`
    }

    const related = data.RelatedTopics?.find((t) => t.Text && t.Text.length > 20)
    if (related?.Text) {
      return `${related.Text}${related.FirstURL ? `\n\nSource: ${related.FirstURL}` : ''}`
    }

    return null
  } catch {
    return null
  }
}

type WikiPage = { title: string; index?: number; extract?: string }

/**
 * Picks the best Wikipedia page for a question and builds a short answer from the sentences
 * that mention what was asked (so "Charles Babbage was a father of what?" finds the
 * "father of the computer" sentence instead of just the first line of the article).
 * Exported for testing: it works on the JSON Wikipedia returns.
 */
export function buildWikipediaAnswer(message: string, pages: WikiPage[]): string | null {
  const qWords = new Set(words(message))
  if (!qWords.size) return null

  const ranked = pages
    .filter((p) => p.extract && !/may refer to:?|can refer to:?/i.test(p.extract.slice(0, 200)))
    .map((p) => {
      const titleHits = words(p.title).filter((w) => qWords.has(w)).length
      const bodyHits = words((p.extract ?? '').slice(0, 1500)).filter((w) => qWords.has(w)).length
      return { p, score: titleHits * 5 + Math.min(bodyHits, 8) - (p.index ?? 0) * 0.5, titleHits, bodyHits }
    })
    // Only trust a page that clearly matches the question, not a random loose hit.
    .filter((x) => x.titleHits >= 1 || x.bodyHits >= 3)
    .sort((a, b) => b.score - a.score)

  const top = ranked[0]
  if (!top) return null

  const text = (top.p.extract ?? '').replace(/\s*\([^)]*\)/g, (m) => (m.length > 40 ? '' : m)).trim()
  const sentences = text.split(/(?<=[.!?])\s+/).filter((x) => x.length > 20)
  if (!sentences.length) return null

  const picked: string[] = [sentences[0]]
  for (const sentence of bestSentences(text, message, 3)) {
    if (!picked.includes(sentence) && picked.length < 3) picked.push(sentence)
  }
  const answer = picked.join(' ').slice(0, 750)
  const url = `https://en.wikipedia.org/wiki/${encodeURIComponent(top.p.title.replace(/ /g, '_'))}`
  return `${answer}\n\nSource: Wikipedia (${url})`
}

/** One Wikipedia request: full-text search for the question, with the intro text of the top pages. */
async function wikipediaAnswer(message: string): Promise<string | null> {
  const query = words(message).slice(0, 8).join(' ')
  if (!query) return null
  try {
    const url =
      'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search' +
      `&gsrsearch=${encodeURIComponent(query)}&gsrlimit=4&gsrnamespace=0` +
      '&prop=extracts&exintro=1&explaintext=1&exsentences=12&exlimit=4'
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(7000) })
    if (!res.ok) return null
    const data = (await res.json()) as { query?: { pages?: Record<string, WikiPage> } }
    const pages = Object.values(data.query?.pages ?? {})
    return buildWikipediaAnswer(message, pages)
  } catch {
    return null
  }
}

/** Wikipedia first (it picks the sentences that answer the question), then DuckDuckGo. Both are free and keyless. */
async function webAnswer(message: string): Promise<string | null> {
  const wiki = await wikipediaAnswer(message)
  if (wiki) return wiki
  return duckDuckGoAnswer(message)
}

// ---------------------------------------------------------------------------------------------
// App help
// ---------------------------------------------------------------------------------------------

const ACTION_REQUEST =
  /\b(can|could|would|will) you\b[^.?!]*\b(add|create|make|delete|remove|edit|change|set|schedule|remind|update|mark|upload)\b|\b(add|create|delete|remove|set|schedule|remind)\b[^.?!]*\bfor me\b/i
const APP_WORDS =
  /\b(focus cadence|study buddie|dashboard|this app|the app|my account|reviewer|subject|task|schedule|calendar|notification|settings?|exam|deadline|class)\b/i

function appAnswer(articles: HelpArticle[], actionRequest = false): string | null {
  if (!articles.length) return null
  const [article] = articles
  const body = article.body.length > MAX_ARTICLE_CHARS ? article.body.slice(0, MAX_ARTICLE_CHARS) + '…' : article.body
  const intro = actionRequest ? "I can't change your data for you, but here is how to do it yourself.\n\n" : ''
  return `${intro}${article.title}\n\n${body}`
}

const THANKS = /^(thanks|thank you|thank u|salamat|ty)\b/i
const BYE = /^(bye|goodbye|see you|paalam)\b/i
const PRACTICE_REQUEST =
  /\b(?:give|ask|make|create|generate)\s+(?:me\s+)?(?:(?:a|an|another|some)\s+)?(?:practice\s+)?(?:problem|question|exercise|challenge)\b|\b(?:challenge|quiz) me\b/i

const PRACTICE_PROBLEMS = [
  { prompt: 'What is 8 × 7?', answer: '56' },
  { prompt: 'What is 45 ÷ 5?', answer: '9' },
  { prompt: 'What is 12 + 19?', answer: '31' },
]

function practiceAnswer(message: string, reviewer: ReviewerInput | null, history: ChatTurn[]): string | null {
  const previous = history.at(-1)
  if (previous?.role !== 'assistant') return null

  if (reviewer) {
    const quiz = (reviewer.content.quiz ?? []).find((item) => previous.content.includes(item.question))
    if (!quiz) return null

    const answer = message.trim().toLowerCase().replace(/[^a-z0-9]/g, '')
    const selectedIndex = /^[a-d]$/.test(answer)
      ? answer.charCodeAt(0) - 97
      : quiz.options.findIndex((option) => option.toLowerCase().replace(/[^a-z0-9]/g, '') === answer)
    if (selectedIndex < 0 || selectedIndex >= quiz.options.length) return null

    const correctLetter = String.fromCharCode(65 + quiz.answer_index)
    const correctOption = quiz.options[quiz.answer_index]
    return selectedIndex === quiz.answer_index
      ? `Correct! ${correctLetter}. ${correctOption}${quiz.explanation ? `\n\n${quiz.explanation}` : ''}`
      : `Not quite. The answer is ${correctLetter}. ${correctOption}${quiz.explanation ? `\n\n${quiz.explanation}` : ''}`
  }

  const problem = PRACTICE_PROBLEMS.find((item) => previous.content.includes(item.prompt))
  if (!problem || !/^-?\d+(?:\.\d+)?$/.test(message.trim())) return null
  return Number(message.trim()) === Number(problem.answer)
    ? 'Correct! Want another problem?'
    : `Not quite. The answer is ${problem.answer}. Want another problem?`
}

function practiceQuestion(reviewer: ReviewerInput | null, history: ChatTurn[]): string {
  if (reviewer) {
    const quiz = reviewer.content.quiz ?? []
    if (!quiz.length) {
      return `Your reviewer "${reviewer.title}" doesn't have quiz questions yet. Ask me to explain one of its key terms, or choose another reviewer.`
    }

    const available = quiz.filter((item) => !history.some((turn) => turn.role === 'assistant' && turn.content.includes(item.question)))
    const item = (available.length ? available : quiz)[0]
    const options = item.options.map((option, index) => `${String.fromCharCode(65 + index)}. ${option}`).join('\n')
    return `From your reviewer "${reviewer.title}":\n\n${item.question}\n\n${options}\n\nReply with the letter or answer text, and I'll check it.`
  }

  const available = PRACTICE_PROBLEMS.filter(
    (item) => !history.some((turn) => turn.role === 'assistant' && turn.content.includes(item.prompt)),
  )
  const problem = (available.length ? available : PRACTICE_PROBLEMS)[0]
  return `Sure - try this math problem: ${problem.prompt} Reply with your answer and I'll check it.`
}

export async function answerQuestionDetailed(
  message: string,
  reviewer: ReviewerInput | null,
  taught: TaughtAnswer[] = [],
  history: ChatTurn[] = [],
  personalTeachings: TaughtAnswer[] = [],
): Promise<AnswerResult> {
  const text = message.trim()
  const done = (reply: string, source: string): AnswerResult => ({ reply, answered: true, source })

  if (!text) return done('Please ask a study question or a Focus Cadence question.', 'empty')
  if (SYSTEM_OR_HACK.test(text)) return done(SAFE_REFUSAL, 'safety')

  if (GREETING.test(text)) {
    return done(
      "Hi, I'm Study Buddie! I can explain school topics, do quick math, look things up on the web, show you how to use Focus Cadence step by step, give study tips, or quiz you on a reviewer. What would you like to do?",
      'greeting',
    )
  }
  if (THANKS.test(text)) return done("You're welcome! Ask me anything else whenever you're ready.", 'thanks')
  if (BYE.test(text)) return done('Bye! Good luck with your studies.', 'bye')

  if (!PRACTICE_REQUEST.test(text)) {
    const checkedAnswer = practiceAnswer(text, reviewer, history)
    if (checkedAnswer) return done(checkedAnswer, 'practice')
  }

  const calc = calculate(text)
  if (calc) return done(calc, 'calculator')

  if (/\b(tip|tips|how to study|study better|study habits|advice)\b/i.test(text) && !/\b(exam|test|memor|focus|procrastinat|motivat)/i.test(text)) {
    return done('Here are some study tips:\n\n- ' + TIPS.join('\n- '), 'tips')
  }

  const appHit = findHelpArticle(text)
  const appFirst = APP_QUESTION.test(text)
  const strongApp = Boolean(appHit && appHit.score >= 4)
  const actionRequest = ACTION_REQUEST.test(text)

  // A clear match with a how-to guide (a whole phrase such as "add a subject") is answered from the guide first.
  if (strongApp && appHit) {
    const app = appAnswer([appHit.article], actionRequest)
    if (app) return done(app, 'help')
  }

  if (PRACTICE_REQUEST.test(text)) {
    return done(practiceQuestion(reviewer, history), 'practice')
  }

  if (reviewer) {
    const fromReviewer = reviewerAnswer(text, reviewer)
    if (fromReviewer) return done(fromReviewer, 'reviewer')
  }

  const personalHit = bestEntry(text, personalTeachings)
  if (personalHit) return done(personalHit.answer, 'personal-teaching')

  // Answers the owner taught come before the built-in library, so they can correct or extend it.
  const taughtHit = bestEntry(text, taught)
  if (taughtHit) return done(taughtHit.answer, 'taught')

  // A weaker app match (a single word like "settings") only wins when nothing above knew the answer.
  if (appFirst && appHit) {
    const app = appAnswer([appHit.article], actionRequest)
    if (app) return done(app, 'help')
  }

  if (appFirst && APP_WORDS.test(text)) {
    const articles = findHelpArticles(text, 1)
    const app = appAnswer(articles, actionRequest)
    if (app) return done(app, 'help')
    return {
      reply: 'I could not find a matching Focus Cadence help topic. Try naming the page or feature, for example "How do I add a task?" or "How do I make a reviewer?"',
      answered: false,
      source: 'unknown-app',
    }
  }

  const fact = bestEntry(text, FACTS)
  if (fact) return done(fact.answer, 'facts')

  const web = await webAnswer(text)
  if (web) return done(web, 'web')

  if (reviewer) {
    return {
      reply: `I couldn't find that in "${reviewer.title}". Try a key term from your notes, or ask for a summary, a quiz, or flashcards.`,
      answered: false,
      source: 'reviewer-miss',
    }
  }

  return {
    reply:
      "I don't know the answer to that yet. Try asking with the exact topic name (for example \"photosynthesis\" or \"Pythagorean theorem\"), or ask how to use a page in Focus Cadence.",
    answered: false,
    source: 'unknown',
  }
}

export async function answerQuestion(message: string, reviewer: ReviewerInput | null, taught: TaughtAnswer[] = []): Promise<string> {
  return (await answerQuestionDetailed(message, reviewer, taught)).reply
}
