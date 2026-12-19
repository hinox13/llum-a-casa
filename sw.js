const prefix = 'llum-' + self.registration.scope
const version = prefix + '-v1'
const files = [
  './',
  'index.html',
  'style.css',
  'bolt.svg',
  'manifest.webmanifest',
  ...['app', 'ui', 'config', 'api', 'prices'].map(
    (name) => 'js/' + name + '.js',
  ),
]
self.addEventListener('install', (event) =>
  event.waitUntil(
    caches
      .open(version)
      .then((cache) => cache.addAll(files))
      .then(() => self.skipWaiting()),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(prefix + '-') && k !== version)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
)
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (
    request.method !== 'GET' ||
    !request.url.startsWith(self.registration.scope)
  )
    return
  event.respondWith(
    fetch(request).catch(
      async () =>
        (await caches.match(request, { ignoreSearch: true })) ||
        Response.error(),
    ),
  )
})
