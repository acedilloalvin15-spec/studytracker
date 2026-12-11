'use client'

import { createClient } from '@/lib/supabase/client'

export type SaveProfileResult = { ok: true } | { ok: false; error: string }

/**
 * Saves fields on the student's profile row, whether or not that row exists yet.
 *
 * Updates when the row exists (needs only the update policy) and creates it when it is
 * missing. Accounts created before profile rows were written only get their row on the
 * first save, so a plain update would silently match nothing and look like a broken
 * Save button. The real error message is returned so the UI can show what went wrong.
 */
export async function saveProfilePatch(userId: string, patch: Record<string, unknown>): Promise<SaveProfileResult> {
  const supabase = createClient()

  const { data: existing, error: readError } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .maybeSingle()
  if (readError) return { ok: false, error: readError.message }

  if (existing) {
    const { error } = await supabase.from('profiles').update(patch).eq('id', userId)
    if (error) return { ok: false, error: error.message }
    return { ok: true }
  }

  const { error } = await supabase.from('profiles').upsert({ id: userId, ...patch })
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}
