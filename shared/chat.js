import { leerCita } from "./cita.js";
import { textoPlano } from "./formato.js";

export const MENSAJE_MAX = 2000;
export const FOTO_HORAS = 24;
export const PAGINA = 40;

/** Un poco menos de 24 h: el reloj del celular y el de Supabase no coinciden, y si no la foto no entra. */
export function expiraFotoIso(ahora = Date.now()) {
  return new Date(ahora + 23 * 60 * 60 * 1000).toISOString();
}

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function esUuid(valor) {
  return UUID.test(String(valor ?? ""));
}

export function claveChatValida(clave) {
  return clave === "general" || esUuid(clave);
}

/** Un evento de tiempo real solo entra al hilo abierto. */
export function perteneceAlChat(msg, yo, chatClave) {
  if (!msg || !yo || !claveChatValida(chatClave)) return false;
  if (chatClave === "general") return msg.destinatario_id == null;
  return (
    (msg.remitente_id === yo && msg.destinatario_id === chatClave) ||
    (msg.remitente_id === chatClave && msg.destinatario_id === yo)
  );
}

export function destinosDeCopia(lista, { claveActual, soloUsuarios }) {
  return (lista || []).filter((destino) => {
    if (!destino?.clave || destino.clave === claveActual) return false;
    if (soloUsuarios && destino.clave === "general") return false;
    return true;
  });
}

export function vistaPrevia(texto) {
  const base = String(texto ?? "").replace(/^Foto · /, "");
  const cita = leerCita(base);
  const limpio = textoPlano(cita ? cita.respuesta || cita.texto : base).trim();
  if (limpio === "Nota de voz" || limpio === "Foto · Nota de voz") return "Nota de voz";
  return limpio || "Sin mensajes";
}
