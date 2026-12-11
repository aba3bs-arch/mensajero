import { clienteAdmin } from "../lib/admin.mjs";
import { cuerpo, responder } from "../lib/http.mjs";
import { nombreSolicitud, ticketSolicitud } from "../../shared/mensajes.js";
import { crearSolicitud, esperarSolicitud } from "../lib/solicitudes.mjs";

export async function handler(event) {
  if (event.httpMethod !== "POST") return responder(405, { error: "Método no permitido" });
  const body = cuerpo(event) || {};
  if (!nombreSolicitud(body.nombre)) return responder(400, { error: "Escribe tu nombre completo." });
  if (!ticketSolicitud(body.ticket)) return responder(400, { error: "No se pudo enviar la solicitud a este celular." });
  const admin = clienteAdmin();
  if (!admin) return responder(503, { error: "Falta configurar Supabase en el servidor." });
  if (body.accion === "esperar") return esperarSolicitud(admin, body);
  return crearSolicitud(admin, body);
}
