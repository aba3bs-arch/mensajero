import { destinoAviso } from "../shared/avisos.js";
import { leerVibrar } from "./preferencias.js";
import { tocarAviso } from "./sonido.js";

export async function ponerBadge(total) {
  if (typeof navigator === "undefined" || !navigator.setAppBadge) return;
  const n = Math.max(0, Math.floor(Number(total) || 0));
  try {
    if (n > 0) await navigator.setAppBadge(n);
    else await navigator.clearAppBadge?.();
  } catch {
    /* El celular no dejó poner el número en el icono. */
  }
}

export function avisarSolicitud({ titulo, cuerpo, visible }) {
  const puente = typeof window !== "undefined" ? window.App3B : null;
  if (puente?.avisarNip) {
    try {
      puente.avisarNip(String(titulo || ""), String(cuerpo || ""));
      if (visible) tocarAviso();
      return;
    } catch {
      /* Sigue el aviso del navegador. */
    }
  }
  tocarAviso();
  mostrarAviso(titulo, cuerpo, "admin");
}

export function avisarLlegada({ titulo, cuerpo, total, clave, visible }) {
  const destino = destinoAviso(clave);
  const puente = typeof window !== "undefined" ? window.App3B : null;
  if (puente?.avisar && !visible) {
    try {
      puente.avisar(String(titulo || ""), String(cuerpo || ""), Number(total) || 0, destino);
      return;
    } catch {
      /* Sigue el aviso del navegador. */
    }
  }
  tocarAviso();
  if (!visible) return mostrarAviso(titulo, cuerpo, clave);
}

export async function mostrarAviso(titulo, cuerpo, clave) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  const opciones = {
    body: cuerpo,
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag: `3b-${clave || "mensajes"}`,
    renotify: true,
    lang: "es",
    silent: false,
    vibrate: leerVibrar() ? [120, 70, 120] : [],
    data: { destino: destinoAviso(clave) },
  };
  try {
    const registro = await navigator.serviceWorker?.ready;
    if (registro) await registro.showNotification(titulo, opciones);
    else new Notification(titulo, opciones);
  } catch {
    /* El aviso no se pudo mostrar. */
  }
}
