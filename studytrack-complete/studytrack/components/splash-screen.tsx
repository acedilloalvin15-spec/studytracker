'use client'

import { useEffect, useState } from 'react'

const KEY = 'focuscadence-splash-seen'

/**
 * Animated logo splash shown once per browser session / app launch.
 * The animation and the fade-out are pure CSS (see "Splash screen" in globals.css),
 * so they start on first paint. JS only removes the element afterwards.
 */
export function SplashScreen() {
  const [gone, setGone] = useState(false)

  useEffect(() => {
    try {
      if (sessionStorage.getItem(KEY)) {
        setGone(true)
        return
      }
      sessionStorage.setItem(KEY, '1')
    } catch {
      /* storage blocked: just play the splash */
    }
    const t = setTimeout(() => setGone(true), 3600)
    return () => clearTimeout(t)
  }, [])

  if (gone) return null

  return (
    <div className="st-splash" role="status" aria-label="Loading Focus Cadence">
      <div className="st-splash-logo" aria-hidden="true">
        {/* eslint-disable @next/next/no-img-element */}
        <img className="st-shadow" src="/brand/splash-shadow.png" alt="" />
        <img className="st-pencil" src="/brand/splash-pencil.png" alt="" />
        <img className="st-word" src="/brand/splash-wordmark.png" alt="" />
        <img className="st-year" src="/brand/splash-year.png" alt="" />
        {/* eslint-enable @next/next/no-img-element */}
      </div>
    </div>
  )
}
