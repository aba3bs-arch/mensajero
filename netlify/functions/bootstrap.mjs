import { clienteAdmin } from "../lib/admin.mjs";
import { secretoConfigurado, secretoOk } from "../lib/clave.mjs";
import { cuerpo, ipDe, responder, textoError } from "../lib/http.mjs";
import { anotarFallo, demasiadosIntentos, limpiarIntentos } from "../lib/intentos.mjs";
import { crearEmpleado } from "../lib/personal.mjs";

export async function handler(event) {
  if (event.httpMethod !== "POST") return responder(405, { error: "Método no permitido" });

  const admin = clienteAdmin();
  if (!admin || !secretoConfigurado()) {
    return responder(503, { error: "Falta configurar Supabase en el servidor." });
  }

  const body = cuerpo(event) || {};
  const ip = `setup:${ipDe(event)}`;
  try {
    if (await demasiadosIntentos(admin, ip)) {
      return responder(429, { error: "Demasiados intentos. Espera 15 minutos." });
    }
    if (!secretoOk(body.clave)) {
      await anotarFallo(admin, ip);
      return responder(401, { error: "La clave de instalación no coincide." });
    }

    const { count, error } = await admin
      .from("empleados")
      .select("id", { count: "exact", head: true });
    if (error) return responder(500, { error: textoError(error, "No se pudo leer el personal.") });
    if ((count ?? 0) > 0) return responder(409, { error: "Ya hay empleados. Entra con tu PIN." });

    await limpiarIntentos(admin, ip);
    return crearEmpleado(admin, body, { forzarAdmin: true });
  } catch (error) {
    return responder(500, { error: textoError(error, "No se pudo crear el encargado.") });
  }
}
