import { MENSAJE_MAX } from "./chat.js";

export function puedeEditarMensaje(msg, yo) {
  return Boolean(msg && yo && msg.remitente_id === yo);
}

export function puedeBorrarMensaje(msg, yo, admin) {
  if (!msg || !yo) return false;
  return Boolean(admin) || msg.remitente_id === yo;
}

export function opcionesDeMensaje(msg, yo, admin, { responder = true } = {}) {
  const lista = [];
  if (responder) lista.push("Responder");
  if (puedeEditarMensaje(msg, yo)) lista.push("Editar");
  if (puedeBorrarMensaje(msg, yo, admin)) lista.push("Borrar");
  lista.push("Reenviar");
  return lista;
}

export function nombreSolicitud(nombre) {
  const limpio = String(nombre ?? "").trim().replace(/\s+/g, " ");
  if (limpio.length < 2 || limpio.length > 80) return "";
  return limpio;
}

export function ticketSolicitud(ticket) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(ticket || ""));
}

export function claveSolicitud(solicitud) {
  const nombre = nombreSolicitud(solicitud?.nombre);
  const creado = String(solicitud?.creado_at || "");
  if (!nombre || !creado) return "";
  return `${nombre}\n${creado}`;
}

export function solicitudesSinVer(clavesVistas, actuales) {
  const vistas = new Set(clavesVistas || []);
  return (actuales || []).filter((item) => {
    const clave = claveSolicitud(item);
    return clave && !vistas.has(clave);
  });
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
