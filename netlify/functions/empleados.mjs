import { clienteAdmin, exigirAdmin } from "../lib/admin.mjs";
import { cuerpo, responder } from "../lib/http.mjs";
import { vaciarMensajes } from "../lib/mensajes.mjs";
import { crearEmpleado, eliminarEmpleado, guardarEmpleado } from "../lib/personal.mjs";
import { atenderSolicitud, listarSolicitudes } from "../lib/solicitudes.mjs";

export async function handler(event) {
  if (event.httpMethod !== "POST") return responder(405, { error: "Método no permitido" });

  const acceso = await exigirAdmin(event.headers?.authorization || event.headers?.Authorization);
  if (acceso.error) return responder(acceso.status, { error: acceso.error });

  const admin = clienteAdmin();
  const body = cuerpo(event) || {};
  if (body.accion === "crear") return crearEmpleado(admin, body);
  if (body.accion === "guardar") return guardarEmpleado(admin, acceso.empleado, body);
  if (body.accion === "eliminar") return eliminarEmpleado(admin, acceso.empleado, body);
  if (body.accion === "vaciar") return vaciarMensajes(admin);
  if (body.accion === "solicitudes") return listarSolicitudes(admin);
  if (body.accion === "atender") return atenderSolicitud(admin, acceso.empleado, body);
  return responder(400, { error: "Acción no reconocida." });
}
