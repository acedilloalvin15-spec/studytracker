import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

const teachingSchema = z.object({
  keywords: z.array(z.string().trim().min(2).max(80)).min(1).max(12),
  answer: z.string().trim().min(1).max(2000),
})

const UUID = /^[0-9a-f-]{36}$/i

async function getUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return { supabase, user }
}

export async function GET() {
  const { supabase, user } = await getUser()
  if (!user) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 })

  const { data, error } = await supabase
    .from('assistant_teachings')
    .select('id, keywords, answer, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) {
    console.error('Could not load personal assistant teachings:', error.message)
    return NextResponse.json({ error: 'Could not load your saved teachings.' }, { status: 500 })
  }
  return NextResponse.json({ teachings: data ?? [] })
}

export async function POST(request: Request) {
  const { supabase, user } = await getUser()
  if (!user) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const parsed = teachingSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Add 1–12 keywords and an answer under 2,000 characters.' }, { status: 400 })
  }

  const keywords = [...new Set(parsed.data.keywords.map((keyword) => keyword.toLowerCase()))]
  const { data, error } = await supabase
    .from('assistant_teachings')
    .insert({ user_id: user.id, keywords, answer: parsed.data.answer })
    .select('id, keywords, answer, created_at')
    .single()

  if (error || !data) {
    console.error('Could not save personal assistant teaching:', error?.message)
    return NextResponse.json({ error: 'Could not save this teaching.' }, { status: 500 })
  }
  return NextResponse.json({ teaching: data }, { status: 201 })
}

export async function DELETE(request: Request) {
  const { supabase, user } = await getUser()
  if (!user) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const id =
    typeof body === 'object' &&
    body !== null &&
    'id' in body &&
    typeof body.id === 'string' &&
    UUID.test(body.id)
      ? body.id
      : null
  if (!id) return NextResponse.json({ error: 'Invalid teaching.' }, { status: 400 })

  const { data, error } = await supabase
    .from('assistant_teachings')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)
    .select('id')
    .maybeSingle()

  if (error) {
    console.error('Could not delete personal assistant teaching:', error.message)
    return NextResponse.json({ error: 'Could not remove this teaching.' }, { status: 500 })
  }
  if (!data) return NextResponse.json({ error: 'Teaching not found.' }, { status: 404 })
  return NextResponse.json({ ok: true })
}
