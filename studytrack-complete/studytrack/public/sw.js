/* Focus Cadence service worker: keeps the app usable when there is no internet. */
const VERSION = 'v6'
const STATIC_CACHE = `focuscadence-static-${VERSION}`
const PAGE_CACHE = `focuscadence-pages-${VERSION}`
const OFFLINE_URL = '/offline'
const MAX_PAGES = 40
const NETWORK_TIMEOUT_MS = 4000

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => Promise.allSettled([OFFLINE_URL, '/icon-192.png', '/icon-512.png'].map((u) => cache.add(u))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = [STATIC_CACHE, PAGE_CACHE]
      await migrateLegacyCaches()
      for (const key of await caches.keys()) {
        if (key.startsWith('focuscadence-') && !keep.includes(key)) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})

// The caches used to be called "studytrack-*". Carry the saved pages over so they still open offline
// right after the update, then remove the old cache. An old cache is only deleted if the copy worked.
// Logos and icons are NOT carried over, so the new branding shows immediately.
function shouldCarryOver(url) {
  const u = new URL(url)
  return u.origin !== self.location.origin || u.pathname.startsWith('/_next/static/')
}

async function migrateLegacyCaches() {
  const legacy = (await caches.keys()).filter((k) => k.startsWith('studytrack-')).sort().reverse() // newest first
  for (const key of legacy) {
    let copied = true
    try {
      const isPages = key.startsWith('studytrack-pages-')
      const isStatic = key.startsWith('studytrack-static-')
      if (isPages || isStatic) {
        const from = await caches.open(key)
        const to = await caches.open(isPages ? PAGE_CACHE : STATIC_CACHE)
        for (const req of await from.keys()) {
          if (isStatic && !shouldCarryOver(req.url)) continue
          if (await to.match(req)) continue
          const res = await from.match(req)
          if (res) await to.put(req, res)
        }
      }
    } catch {
      copied = false
    }
    if (copied) await caches.delete(key)
  }
}

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CACHE_PAGES') {
    event.waitUntil(cachePages(event.data.urls || []))
  }
})

self.addEventListener('push', (event) => {
  if (!event.data) return
  event.waitUntil(
    (async () => {
      // Some senders do not send JSON. Fall back to the raw text instead of
      // crashing here and silently dropping the notification.
      let payload
      try {
        payload = event.data.json()
      } catch {
        payload = { title: 'Focus Cadence', body: event.data.text() }
      }
      await self.registration.showNotification(payload.title || 'Focus Cadence', {
        body: payload.body ?? '',
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag: payload.notificationKey,
        renotify: false,
        data: { url: payload.url },
      })
    })(),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL(event.notification.data?.url || '/notifications', self.location.origin).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const existing = clients.find((client) => client.url === target)
      if (existing) return existing.focus()
      return self.clients.openWindow(target)
    }),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  // Profile pictures live on the database host: keep a copy so they also show offline.
  if (req.url.includes('/storage/v1/object/public/avatars/')) {
    event.respondWith(cacheFirst(req))
    return
  }
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/auth/')) return

  const isStatic =
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/_next/image') ||
    /\.(?:png|jpg|jpeg|gif|webp|svg|ico|woff2?)$/i.test(url.pathname)

  if (isStatic) {
    event.respondWith(cacheFirst(req))
  } else if (req.mode === 'navigate') {
    event.respondWith(networkFirstPage(req))
  }
})

async function cacheFirst(req) {
  const cache = await caches.open(STATIC_CACHE)
  const hit = await cache.match(req)
  if (hit) return hit
  try {
    const res = await fetch(req)
    if (res.ok || res.type === 'opaque') cache.put(req, res.clone())
    return res
  } catch {
    return Response.error()
  }
}

function fetchWithTimeout(req, ms) {
  if (!ms) return fetch(req)
  return Promise.race([fetch(req), new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))])
}

async function networkFirstPage(req) {
  const cache = await caches.open(PAGE_CACHE)
  const cached = await cache.match(req.url, { ignoreVary: true })
  try {
    // With a saved copy, give up on a slow network after a few seconds and show the saved page.
    const res = await fetchWithTimeout(req, cached ? NETWORK_TIMEOUT_MS : 0)
    const isHtml = (res.headers.get('content-type') || '').includes('text/html')
    if (res.ok && !res.redirected && isHtml) {
      cache.put(req.url, res.clone()).then(() => trimCache(cache))
    }
    return res
  } catch {
    if (cached) return cached
    // Same page with a different ?query (for example /reviewers?id=...): the saved page can still show it.
    const sameLocation = await cache.match(req.url, { ignoreSearch: true, ignoreVary: true })
    if (sameLocation) return sameLocation
    const offline = await caches.match(OFFLINE_URL)
    return offline || new Response('You are offline.', { status: 503, headers: { 'Content-Type': 'text/plain' } })
  }
}

async function trimCache(cache) {
  const keys = await cache.keys()
  if (keys.length > MAX_PAGES) {
    await Promise.all(keys.slice(0, keys.length - MAX_PAGES).map((k) => cache.delete(k)))
  }
}

// Saves the main pages (and the scripts they need) so they open offline even if never visited.
async function cachePages(urls) {
  const pages = await caches.open(PAGE_CACHE)
  const statics = await caches.open(STATIC_CACHE)
  await Promise.allSettled(
    urls.map(async (u) => {
      const url = new URL(u, self.location.origin)
      if (url.origin !== self.location.origin) return
      const res = await fetch(url.toString(), { credentials: 'same-origin', headers: { Accept: 'text/html' } })
      const isHtml = (res.headers.get('content-type') || '').includes('text/html')
      if (!res.ok || res.redirected || !isHtml) return
      const html = await res.clone().text()
      await pages.put(url.toString(), res)
      const assets = new Set(html.match(/\/_next\/static\/[^"'\\\s)<>]+\.(?:js|css)/g) || [])
      await Promise.allSettled(
        [...assets].map(async (a) => {
          if (await statics.match(a)) return
          const r = await fetch(a)
          if (r.ok) await statics.put(a, r)
        }),
      )
    }),
  )
}
