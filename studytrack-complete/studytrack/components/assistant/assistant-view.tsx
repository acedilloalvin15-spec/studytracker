'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUp, Brain, Check, Copy, GraduationCap, Lightbulb, ListChecks, Loader2, Paperclip, Sparkles, ThumbsDown, ThumbsUp, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

export type AssistantMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  feedback?: number | null
  attachmentName?: string
}

type ReviewerOption = { id: string; title: string }
type PersonalTeaching = { id: string; keywords: string[]; answer: string }

const CARDS = [
  { text: 'Explain photosynthesis in simple words', className: 'from-violet-500 to-fuchsia-500' },
  { text: 'Make me a study plan for this week', className: 'from-sky-500 to-blue-600' },
]

const ROWS = [
  { text: 'Quiz me on my reviewer', icon: GraduationCap },
  { text: 'How do I add an exam?', icon: ListChecks },
  { text: 'Give me study tips', icon: Lightbulb },
  { text: 'What is the Pythagorean theorem?', icon: Sparkles },
]

function Typing() {
  return (
    <div className="flex items-center gap-1 py-2" aria-label="Assistant is typing">
      {[0, 1, 2].map((i) => (
        <span key={i} className="size-2 animate-bounce rounded-full bg-muted-foreground/60" style={{ animationDelay: `${i * 150}ms` }} />
      ))}
    </div>
  )
}

function TeachingsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [teachings, setTeachings] = useState<PersonalTeaching[]>([])
  const [keywords, setKeywords] = useState('')
  const [answer, setAnswer] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    let active = true
    setLoading(true)
    void fetch('/api/assistant/teachings')
      .then(async (res) => {
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error ?? 'Could not load your saved teachings.')
        if (active) setTeachings(data.teachings ?? [])
      })
      .catch((error: unknown) => {
        if (active) toast.error(error instanceof Error ? error.message : 'Could not load your saved teachings.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [open])

  async function saveTeaching(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const terms = [...new Set(keywords.split(/[,\n]/).map((term) => term.trim().toLowerCase()).filter(Boolean))]
    if (!terms.length || terms.length > 12 || terms.some((term) => term.length < 2 || term.length > 80)) {
      toast.error('Enter 1–12 keywords or phrases, each 2–80 characters.')
      return
    }
    if (!answer.trim() || answer.trim().length > 2000) {
      toast.error('Enter an answer under 2,000 characters.')
      return
    }

    setSaving(true)
    try {
      const res = await fetch('/api/assistant/teachings', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ keywords: terms, answer: answer.trim() }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error ?? 'Could not save this teaching.')
      setTeachings((current) => [data.teaching, ...current].slice(0, 50))
      setKeywords('')
      setAnswer('')
      toast.success('Saved. Study Buddie will use this for related questions.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save this teaching.')
    } finally {
      setSaving(false)
    }
  }

  async function removeTeaching(id: string) {
    try {
      const res = await fetch('/api/assistant/teachings', {
        method: 'DELETE',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error ?? 'Could not remove this teaching.')
      setTeachings((current) => current.filter((teaching) => teaching.id !== id))
      toast.success('Teaching removed.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not remove this teaching.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Teach Study Buddie</DialogTitle>
          <DialogDescription>
            Save keywords and an accurate answer. Examples are private to your account and personalize replies, but do not retrain the underlying AI model.
          </DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-3" onSubmit={(event) => void saveTeaching(event)}>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Keywords or phrases <span className="text-xs font-normal text-muted-foreground">Separate up to 12 with commas</span>
            <Input
              value={keywords}
              onChange={(event) => setKeywords(event.target.value)}
              placeholder="e.g. photosynthesis, chlorophyll"
              maxLength={1000}
              required
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Answer
            <Textarea
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              placeholder="Write the explanation you want Study Buddie to use."
              maxLength={2000}
              rows={4}
              required
            />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="flex h-10 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Brain className="size-4" aria-hidden="true" />}
            Save teaching
          </button>
        </form>
        <section aria-label="Saved teachings" className="flex flex-col gap-2 border-t pt-4">
          <h3 className="text-sm font-semibold">Your saved teachings</h3>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading saved teachings…</p>
          ) : teachings.length === 0 ? (
            <p className="text-sm text-muted-foreground">No teachings yet. Add keywords and an answer above to personalize Study Buddie.</p>
          ) : (
            <ul className="flex max-h-56 flex-col gap-2 overflow-y-auto">
              {teachings.map((teaching) => (
                <li key={teaching.id} className="flex items-start gap-3 rounded-xl border p-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-muted-foreground">{teaching.keywords.join(' · ')}</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm">{teaching.answer}</p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove teaching for ${teaching.keywords[0]}`}
                    onClick={() => void removeTeaching(teaching.id)}
                    className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-destructive"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </DialogContent>
    </Dialog>
  )
}

export function AssistantView({
  initialMessages,
  reviewers,
}: {
  initialMessages: AssistantMessage[]
  reviewers: ReviewerOption[]
}) {
  const [messages, setMessages] = useState<AssistantMessage[]>(initialMessages)
  const [input, setInput] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const [reviewerId, setReviewerId] = useState('')
  const [sending, setSending] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [teachingsOpen, setTeachingsOpen] = useState(false)
  const scrollRef = useRef<HTMLElement>(null)
  const attachmentInputRef = useRef<HTMLInputElement>(null)

  // The chat is a full-screen overlay: freeze the page behind it so the screen cannot be dragged
  // sideways or bounce up and down. Only the message list scrolls.
  useEffect(() => {
    const html = document.documentElement
    const body = document.body
    const prev = [html.style.overflow, body.style.overflow, html.style.overscrollBehavior, body.style.overscrollBehavior]
    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    html.style.overscrollBehavior = 'none'
    body.style.overscrollBehavior = 'none'
    return () => {
      html.style.overflow = prev[0]
      body.style.overflow = prev[1]
      html.style.overscrollBehavior = prev[2]
      body.style.overscrollBehavior = prev[3]
    }
  }, [])

  // Scroll only the message list (not the whole page) to the newest message.
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [messages, sending])

  async function send(text: string) {
    const message = text.trim()
    if ((!message && !attachment) || sending) return
    if (message.length > 1000) {
      toast.error('Please keep your message under 1,000 characters.')
      return
    }

    const tempId = `temp-${Date.now()}`
    const sentAttachment = attachment
    setMessages((prev) => [
      ...prev,
      { id: tempId, role: 'user', content: message || 'Please make a reviewer from this file.', attachmentName: sentAttachment?.name },
    ])
    setInput('')
    setSending(true)

    try {
      const body = new FormData()
      body.append('message', message || 'Make a reviewer based on the attached file.')
      if (reviewerId) body.append('reviewerId', reviewerId)
      if (sentAttachment) body.append('file', sentAttachment)
      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        body,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== tempId))
        setInput(message)
        toast.error(data.error ?? 'The assistant could not answer. Please try again.')
        return
      }
      setMessages((prev) => [
        ...prev.map((m) => (m.id === tempId ? { ...m, id: `saved-${tempId}` } : m)),
        data.reply ?? { id: `reply-${Date.now()}`, role: 'assistant', content: '' },
      ])
      setAttachment((current) => (current === sentAttachment ? null : current))
      if (attachmentInputRef.current) attachmentInputRef.current.value = ''
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== tempId))
      setInput(message)
      toast.error('No internet connection. Please try again when you are back online.')
    } finally {
      setSending(false)
    }
  }

  async function rate(id: string, value: 1 | -1) {
    const previous = messages.find((m) => m.id === id)?.feedback ?? null
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, feedback: value } : m)))
    try {
      const res = await fetch('/api/assistant/feedback', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id, feedback: value }),
      })
      if (!res.ok) throw new Error()
    } catch {
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, feedback: previous } : m)))
      toast.error('Could not save your feedback. Please try again.')
    }
  }

  async function copy(m: AssistantMessage) {
    try {
      await navigator.clipboard.writeText(m.content)
      setCopiedId(m.id)
      setTimeout(() => setCopiedId(null), 1500)
    } catch {
      toast.error('Could not copy. Please select the text instead.')
    }
  }

  async function clearChat() {
    if (!window.confirm('Clear the whole chat? This cannot be undone.')) return
    const res = await fetch('/api/assistant/chat', { method: 'DELETE' })
    if (res.ok) {
      setMessages([])
      toast.success('Chat cleared.')
    } else {
      toast.error('Could not clear the chat. Please try again.')
    }
  }

  const canSend = (input.trim().length > 0 || attachment !== null) && !sending

  return (
    <div className="fixed inset-0 z-50 flex h-dvh w-full flex-col overflow-hidden overscroll-none bg-background">
      <header className="flex h-14 shrink-0 items-center justify-between border-b px-3">
        <Link href="/dashboard" aria-label="Back" className="flex size-10 items-center justify-center rounded-full hover:bg-muted">
          <ArrowLeft className="size-5" />
        </Link>
        <div className="flex items-center gap-1.5 font-semibold">
          Study Buddie
          <span className="rounded-full bg-amber-300 px-1.5 py-0.5 text-[9px] leading-none font-bold text-amber-950">
            BETA
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setTeachingsOpen(true)}
            aria-label="Teach Study Buddie"
            className="flex h-10 items-center justify-center gap-1.5 rounded-full px-2 text-sm hover:bg-muted"
          >
            <Brain className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Teach</span>
          </button>
          <button
            type="button"
            onClick={clearChat}
            aria-label="Clear chat"
            disabled={messages.length === 0}
            className="flex size-10 items-center justify-center rounded-full hover:bg-muted disabled:opacity-40"
          >
            <Trash2 className="size-5" />
          </button>
        </div>
      </header>

      <main ref={scrollRef} className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-4 py-4">
        <div className="mx-auto flex w-full max-w-2xl min-w-0 flex-col gap-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center gap-6 pt-6">
              <div className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 via-fuchsia-500 to-blue-500 text-white shadow-lg">
                <Sparkles className="size-8" />
              </div>
              <div className="grid w-full grid-cols-2 gap-3">
                {CARDS.map((c) => (
                  <button
                    key={c.text}
                    type="button"
                    onClick={() => send(c.text)}
                    disabled={sending}
                    className={cn(
                      'flex h-36 items-end rounded-2xl bg-gradient-to-br p-3 text-left text-sm font-medium text-white shadow-md transition hover:brightness-110 disabled:opacity-60',
                      c.className,
                    )}
                  >
                    {c.text}
                  </button>
                ))}
              </div>
              <div className="flex w-full flex-col gap-2">
                {ROWS.map((r) => (
                  <button
                    key={r.text}
                    type="button"
                    onClick={() => send(r.text)}
                    disabled={sending}
                    className="flex items-center gap-3 rounded-2xl bg-muted/60 px-4 py-3 text-left text-sm font-medium transition hover:bg-muted disabled:opacity-60"
                  >
                    <r.icon className="size-4 text-muted-foreground" aria-hidden="true" />
                    {r.text}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) =>
            m.role === 'user' ? (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[80%] min-w-0 rounded-3xl bg-primary px-4 py-2.5 text-sm text-primary-foreground">
                  {m.attachmentName && <p className="mb-1 flex items-center gap-1 text-xs opacity-80"><Paperclip className="size-3" aria-hidden="true" />{m.attachmentName}</p>}
                  <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.content}</p>
                </div>
              </div>
            ) : (
              <div key={m.id} className="flex min-w-0 gap-3">
                <div className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-500 text-white">
                  <Sparkles className="size-3.5" />
                </div>
                <div className="flex min-w-0 max-w-[85%] flex-col gap-1">
                  <div className="whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">{m.content}</div>
                  {m.content && (
                    <div className="flex gap-1 text-muted-foreground">
                      <button type="button" aria-label="Copy" onClick={() => copy(m)} className="rounded-full p-1.5 hover:bg-muted">
                        {copiedId === m.id ? <Check className="size-4" /> : <Copy className="size-4" />}
                      </button>
                      {!m.id.startsWith('temp-') && !m.id.startsWith('reply-') && (
                        <>
                          <button
                            type="button"
                            aria-label="Helpful"
                            aria-pressed={m.feedback === 1}
                            onClick={() => rate(m.id, 1)}
                            className={cn('rounded-full p-1.5 hover:bg-muted', m.feedback === 1 && 'text-primary')}
                          >
                            <ThumbsUp className="size-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Not helpful"
                            aria-pressed={m.feedback === -1}
                            onClick={() => rate(m.id, -1)}
                            className={cn('rounded-full p-1.5 hover:bg-muted', m.feedback === -1 && 'text-destructive')}
                          >
                            <ThumbsDown className="size-4" />
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ),
          )}

          {sending && (
            <div className="flex gap-3">
              <div className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-500 text-white">
                <Sparkles className="size-3.5" />
              </div>
              <Typing />
            </div>
          )}
        </div>
      </main>

      <footer className="shrink-0 border-t bg-background px-4 pt-2 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
        <div className="mx-auto flex max-w-2xl flex-col gap-2">
          <input
            ref={attachmentInputRef}
            type="file"
            accept=".pdf,.docx,.txt,.md"
            className="sr-only"
            aria-label="Attach a study file"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (!file) return
              const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
              if (!['pdf', 'docx', 'txt', 'md'].includes(extension)) {
                toast.error('Attach a PDF, Word (.docx), or text (.txt/.md) file.')
                event.target.value = ''
                return
              }
              if (file.size > 4 * 1024 * 1024) {
                toast.error('That file is over 4 MB. Please choose a smaller file.')
                event.target.value = ''
                return
              }
              setAttachment(file)
            }}
          />
          {attachment && (
            <div
              role="status"
              className="flex min-w-0 items-center gap-2 self-start rounded-xl border bg-muted/60 px-3 py-2 text-xs"
            >
              <Paperclip className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="max-w-[min(70vw,20rem)] truncate">{attachment.name}</span>
              <span className="shrink-0 text-muted-foreground">Ready to send</span>
              <button
                type="button"
                aria-label="Remove attached file"
                onClick={() => {
                  setAttachment(null)
                  if (attachmentInputRef.current) attachmentInputRef.current.value = ''
                }}
                className="rounded-full p-1 hover:bg-background"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
          {reviewers.length > 0 && (
            <label className="flex items-center gap-2 px-1 text-xs text-muted-foreground">
              Reviewer:
              <select
                value={reviewerId}
                onChange={(e) => setReviewerId(e.target.value)}
                className="max-w-[60%] rounded-full border bg-background px-2 py-1 text-base text-foreground"
              >
                <option value="">None</option>
                {reviewers.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <form
            className="flex items-center gap-2 rounded-full border bg-muted/50 py-1.5 pr-1.5 pl-4"
            onSubmit={(e) => {
              e.preventDefault()
              void send(input)
            }}
          >
            <button
              type="button"
              aria-label="Attach a study file"
              title="Attach a PDF, Word, or text file"
              disabled={sending}
              onClick={() => attachmentInputRef.current?.click()}
              className="flex h-9 shrink-0 items-center justify-center gap-1 rounded-full px-2 text-xs text-muted-foreground hover:bg-background disabled:opacity-50"
            >
              <Paperclip className="size-4" aria-hidden="true" />
              <span>Attach</span>
            </button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything…"
              maxLength={1000}
              disabled={sending}
              className="min-w-0 flex-1 bg-transparent py-1.5 text-base outline-none placeholder:text-muted-foreground"
            />
            <button
              type="submit"
              aria-label="Send"
              disabled={!canSend}
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-500 text-white disabled:opacity-50"
            >
              {canSend ? <ArrowUp className="size-4" /> : <Sparkles className="size-4" />}
            </button>
          </form>
          <p className="px-2 text-center text-[11px] text-muted-foreground">
            Attach a PDF, Word, or text file to make a source-based reviewer. Answers can be wrong; check important details with your notes or teacher.
          </p>
        </div>
      </footer>
      <TeachingsDialog open={teachingsOpen} onOpenChange={setTeachingsOpen} />
    </div>
  )
}
