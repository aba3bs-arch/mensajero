import { clienteAdmin } from "../lib/admin.mjs";
import { secretoConfigurado } from "../lib/clave.mjs";
import { cuerpo, responder, textoError } from "../lib/http.mjs";
import { crearEmpleado } from "../lib/personal.mjs";

export async function handler(event) {
  if (event.httpMethod !== "POST") return responder(405, { error: "Método no permitido" });

  const admin = clienteAdmin();
  if (!admin || !secretoConfigurado()) {
    return responder(503, { error: "Falta configurar Supabase en el servidor." });
  }

  const body = cuerpo(event) || {};
  try {
    const { count, error } = await admin
      .from("empleados")
      .select("id", { count: "exact", head: true });
    if (error) return responder(500, { error: textoError(error, "No se pudo leer el personal.") });
    if ((count ?? 0) > 0) return responder(409, { error: "Ya hay empleados. Entra con tu PIN." });

    return crearEmpleado(admin, body, { forzarAdmin: true });
  } catch (error) {
    return responder(500, { error: textoError(error, "No se pudo crear el encargado.") });
  }
}
