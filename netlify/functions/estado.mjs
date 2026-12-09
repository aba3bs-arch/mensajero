import { clienteAdmin, leerEntorno } from "../lib/admin.mjs";
import { secretoConfigurado } from "../lib/clave.mjs";
import { responder, textoError } from "../lib/http.mjs";

export async function handler(event) {
  if (event.httpMethod !== "GET") return responder(405, { error: "Método no permitido" });

  const { url, anon, service } = leerEntorno();
  const configurado = Boolean(url && anon && service && secretoConfigurado());
  if (!configurado) return responder(200, { configurado: false, hayEmpleados: null, error: null });

  const admin = clienteAdmin();
  const { count, error } = await admin
    .from("empleados")
    .select("id", { count: "exact", head: true });
  if (error) {
    return responder(200, {
      configurado: true,
      hayEmpleados: null,
      error: textoError(error, "No se pudo conectar con Supabase."),
    });
  }
  return responder(200, { configurado: true, hayEmpleados: (count ?? 0) > 0, error: null });
}
