const prefix = 'seatfinder-' + self.registration.scope + '-'
const version = prefix + build

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(version).then((cache) => cache.addAll(assets)))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys.filter((k) => k.startsWith(prefix) && k !== version).map((k) => caches.delete(k)),
      )
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !assets.includes(url.pathname))
    return
  event.respondWith(
    (async () => {
      const cache = await caches.open(version)
      if (event.request.mode === 'navigate') {
        try {
          const live = await fetch(event.request)
          if (live.ok) return live
        } catch {}
      }
      return (await cache.match(url.pathname)) || fetch(event.request)
    })(),
  )
})
