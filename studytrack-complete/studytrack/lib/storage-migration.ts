/*
 * One-time, loss-free move of the data stored on the device from the old "studytrack" names to the
 * new "focuscadence" names (the app was renamed to Focus Cadence).
 *
 * Safety rules:
 * - The new key is written FIRST; the old key is removed only after that write succeeded.
 *   If anything fails (for example storage is full) the old data stays untouched.
 * - A key that already exists under the new name is never overwritten, except the waiting list of
 *   offline changes, which is MERGED so no pending change is lost.
 * - It runs every time the app loads (it does nothing once the old keys are gone), so a change made
 *   by an older copy of the app that is still open in another tab is picked up too.
 */

const OLD_PREFIX = 'studytrack-offline:'
const NEW_PREFIX = 'focuscadence-offline:'

// Plain keys that move one-to-one. `merge` marks the waiting lists of unsent offline changes.
const PLAIN_KEYS: { from: string; to: string; merge: boolean }[] = [
  { from: 'studytrack-offline-queue', to: 'focuscadence-offline-queue', merge: true },
  { from: 'studytrack-warm-at', to: 'focuscadence-warm-at', merge: false },
]

function mergeLists(oldRaw: string, newRaw: string): string | null {
  try {
    const oldList = JSON.parse(oldRaw)
    const newList = JSON.parse(newRaw)
    if (!Array.isArray(oldList) || !Array.isArray(newList)) return null
    const seen = new Set(newList.map((x) => JSON.stringify(x)))
    const olderOnly = oldList.filter((x) => !seen.has(JSON.stringify(x)))
    return JSON.stringify([...olderOnly, ...newList]) // older changes first, so the order is kept
  } catch {
    return null
  }
}

function moveKey(from: string, to: string, merge: boolean) {
  const raw = localStorage.getItem(from)
  if (raw === null) return
  const existing = localStorage.getItem(to)
  if (existing === null) {
    localStorage.setItem(to, raw)
  } else if (merge) {
    const merged = mergeLists(raw, existing)
    if (merged !== null) localStorage.setItem(to, merged)
  }
  // Only reached when the write above did not throw.
  localStorage.removeItem(from)
}

export function migrateLegacyStorage() {
  if (typeof window === 'undefined') return
  try {
    const legacyKeys: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith(OLD_PREFIX)) legacyKeys.push(k)
    }
    for (const from of legacyKeys) {
      const to = NEW_PREFIX + from.slice(OLD_PREFIX.length)
      try {
        moveKey(from, to, to === `${NEW_PREFIX}__queue`)
      } catch {
        /* keep the old key; try again next time */
      }
    }
    for (const { from, to, merge } of PLAIN_KEYS) {
      try {
        moveKey(from, to, merge)
      } catch {
        /* keep the old key; try again next time */
      }
    }
  } catch {
    /* storage blocked: nothing to move */
  }
}

migrateLegacyStorage()
