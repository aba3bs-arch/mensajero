import { clienteAdmin, exigirEmpleado } from "../lib/admin.mjs";
import { cuerpo, responder } from "../lib/http.mjs";
import { borrarUno, editarUno, vaciarMensajes } from "../lib/mensajes.mjs";

export async function handler(event) {
  if (event.httpMethod !== "POST") return responder(405, { error: "Método no permitido" });
  const acceso = await exigirEmpleado(event.headers?.authorization || event.headers?.Authorization);
  if (acceso.error) return responder(acceso.status, { error: acceso.error });
  const admin = clienteAdmin();
  if (!admin) return responder(503, { error: "Falta configurar Supabase en el servidor." });
  const body = cuerpo(event) || {};
  if (body.accion === "borrar") return borrarUno(admin, acceso.empleado, body);
  if (body.accion === "editar") return editarUno(admin, acceso.empleado, body);
  if (body.accion === "vaciar") {
    if (!acceso.empleado.admin) return responder(403, { error: "Solo un administrador puede hacer esto." });
    return vaciarMensajes(admin);
  }
  return responder(400, { error: "Acción no reconocida." });
}
