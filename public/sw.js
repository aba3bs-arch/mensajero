self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const destino = new URL(event.request.url);
  if (destino.origin !== self.location.origin) return;
  if (destino.pathname.startsWith("/api/")) return;
  event.respondWith(fetch(event.request));
});

function destinoSeguro(valor) {
  if (valor === "/#/chats") return valor;
  if (typeof valor === "string" && /^\/#\/chat\/[A-Za-z0-9-]+$/.test(valor)) return valor;
  return "/#/chats";
}

async function abrir(destino) {
  const todos = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const abierto = todos.find((cliente) => cliente.url.startsWith(self.location.origin));
  if (abierto) {
    await abierto.focus();
    if (typeof abierto.navigate === "function") await abierto.navigate(new URL(destino, self.location.origin).href);
    else abierto.postMessage({ tipo: "abrir", destino });
    return;
  }
  await self.clients.openWindow(destino);
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const destino = destinoSeguro(event.notification.data?.destino);
  event.waitUntil(abrir(destino));
});
