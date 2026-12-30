'use client'

import { useEffect, useState, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { useTheme } from 'next-themes'
import { burstSparks } from '@/lib/theme-sparks'

/** Eclipse switch: the sun stays put and the moon slides across it for dark mode. */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    const root = document.documentElement
    const toDark = !root.classList.contains('dark')
    const apply = () => {
      root.classList.toggle('dark', toDark)
      flushSync(() => setTheme(toDark ? 'dark' : 'light'))
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return apply()

    const box = event.currentTarget.getBoundingClientRect()
    burstSparks(box.right - box.height / 2, box.top + box.height / 2, toDark)

    // Older browsers without view transitions just switch colors right away.
    if (!document.startViewTransition) return apply()
    root.setAttribute('data-theme-switch', '')
    const transition = document.startViewTransition(apply)
    const done = () => {
      // A quick second click starts a new transition; leave the flag for that one.
      if (latest === transition) root.removeAttribute('data-theme-switch')
    }
    latest = transition
    transition.finished.then(done, done)
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={mounted ? resolvedTheme === 'dark' : undefined}
      aria-label="Dark mode"
      onClick={toggle}
      className="eclipse-toggle"
    >
      <span className="eclipse-sun" />
      <span className="eclipse-moon" />
    </button>
  )
}

let latest: ViewTransition | undefined
