// Service worker de Workpulse: la app funciona sin conexión en campo.
//  - Al instalarse, descarga la página y todos los archivos que enlaza, de modo
//    que ya la PRIMERA visita deja la app disponible sin conexión.
//  - HTML: red primero (nunca servir una versión vieja tras un despliegue).
//  - Archivos con hash: caché primero (inmutables).
//  - Solo se guardan respuestas correctas, y al activarse una versión nueva se
//    borran las cachés anteriores.
const RUNTIME = 'workpulse-v2'

async function precache() {
  const cache = await caches.open(RUNTIME)
  const res = await fetch('./', { cache: 'no-cache' })
  if (!res.ok) return
  const html = await res.clone().text()
  await cache.put('./', res)
  const urls = [...html.matchAll(/(?:src|href)="(\.?\/?assets\/[^"]+|[^":]+\.(?:svg|webmanifest))"/g)].map((m) => m[1])
  await Promise.all([...new Set(urls)].map((u) => cache.add(u).catch(() => {})))
}

self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(precache().catch(() => {}))
})

self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== RUNTIME).map((k) => caches.delete(k))))
    .then(() => self.clients.claim())
))

const store = (req, res) => {
  if (res && res.ok && res.type === 'basic') {
    const copy = res.clone()
    caches.open(RUNTIME).then((c) => c.put(req, copy))
  }
  return res
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return

  if (e.request.mode === 'navigate' || url.pathname.endsWith('.html')) {
    e.respondWith(
      fetch(e.request).then((r) => store(e.request, r)).catch(() =>
        caches.match(e.request).then((hit) => hit || caches.match('./')))
    )
  } else {
    e.respondWith(
      caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => store(e.request, r)))
    )
  }
})
