self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Chrome pide un manejador fetch para ofrecer Instalar. El chat y el PIN
// siguen yendo a la red: no se guarda una copia vieja del sitio.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const destino = new URL(event.request.url);
  if (destino.origin !== self.location.origin) return;
  if (destino.pathname.startsWith("/api/")) return;
  event.respondWith(fetch(event.request));
});
