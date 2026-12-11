import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { safeNext } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get('code')
  const next = safeNext(searchParams.get('next'))

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // Make sure a profile row exists (Google sign-ups and email confirmations land
      // here), so the Settings page can always update it later. Best effort: the row
      // is also created on the first profile save.
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (user) {
          const { data: existing } = await supabase
            .from('profiles')
            .select('id')
            .eq('id', user.id)
            .maybeSingle()
          if (!existing) {
            await supabase.from('profiles').upsert({
              id: user.id,
              full_name: (user.user_metadata?.full_name as string | undefined) ?? null,
            })
          }
        }
      } catch {
        // Ignore: saving the profile will create the row if it is still missing.
      }
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`)
}
