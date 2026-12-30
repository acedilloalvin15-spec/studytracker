/** Swirl of sparks around the toggle's sun, drawn on a temporary full-screen canvas. */
export function burstSparks(x: number, y: number, toDark: boolean) {
  document.querySelector('.theme-sparks')?.remove()
  const canvas = document.createElement('canvas')
  canvas.className = 'theme-sparks'
  canvas.setAttribute('aria-hidden', 'true')
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = window.innerWidth * dpr
  canvas.height = window.innerHeight * dpr
  ctx.scale(dpr, dpr)
  ctx.lineCap = 'round'
  document.body.appendChild(canvas)

  const duration = 1200
  const sparks = Array.from({ length: 110 }, () => ({
    angle: Math.random() * Math.PI * 2,
    radius: 12 + Math.random() * 14,
    push: 30 + Math.random() ** 2 * 260,
    spin: 0.8 + Math.random() * 1.6,
    hue: Math.random() * 30 - 15,
    width: 0.6 + Math.random() * 1.4,
    delay: Math.random() * 150,
  }))
  const start = performance.now()

  function frame(now: number) {
    if (!canvas.isConnected || !ctx) return
    const elapsed = now - start
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)

    for (const s of sparks) {
      const t = Math.min(Math.max((elapsed - s.delay) / (duration - 150), 0), 1)
      if (t <= 0 || t >= 1) continue
      const at = (p: number) => {
        const ease = 1 - (1 - p) ** 3
        const a = s.angle + s.spin * ease
        const r = s.radius + s.push * ease
        return [x + Math.cos(a) * r, y + Math.sin(a) * r] as const
      }
      // Dark: gold -> pink -> violet. Light: pink -> red -> orange.
      const hue = (toDark ? 45 - 140 * t : 340 + 45 * t) + s.hue
      const light = toDark ? 75 - 15 * t : 62
      ctx.strokeStyle = `hsl(${(hue + 360) % 360} 90% ${light}% / ${1 - t * t})`
      ctx.lineWidth = s.width
      ctx.beginPath()
      ctx.moveTo(...at(Math.max(t - 0.05, 0)))
      ctx.lineTo(...at(t))
      ctx.stroke()
    }

    if (elapsed < duration) requestAnimationFrame(frame)
    else canvas.remove()
  }
  requestAnimationFrame(frame)
}
