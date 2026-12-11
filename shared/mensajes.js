import { MENSAJE_MAX } from "./chat.js";

export function puedeEditarMensaje(msg, yo) {
  return Boolean(msg && yo && msg.remitente_id === yo);
}

export function puedeBorrarMensaje(msg, yo, admin) {
  if (!msg || !yo) return false;
  return Boolean(admin) || msg.remitente_id === yo;
}

export function nombreSolicitud(nombre) {
  const limpio = String(nombre ?? "").trim().replace(/\s+/g, " ");
  if (limpio.length < 2 || limpio.length > 80) return "";
  return limpio;
}

export function mensajeParaGuardar(texto, { voz = false } = {}) {
  const limpio = String(texto ?? "").trim();
  if (!limpio && voz) return "Nota de voz";
  return limpio;
}

export function errorAlEditar(texto, { archivo = false, voz = false } = {}) {
  const guardado = mensajeParaGuardar(texto, { voz });
  if (!guardado && !archivo) return "Escribe el mensaje.";
  if (guardado.length > MENSAJE_MAX) return "El mensaje es demasiado largo.";
  return "";
}
