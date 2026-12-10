import { validarPin } from "../../shared/pin.js";
import { clienteAdmin, clienteAnon } from "../lib/admin.mjs";
import { claveDePin } from "../lib/clave.mjs";
import { cuerpo, ipDe, responder, textoError } from "../lib/http.mjs";
import { anotarFallo, demasiadosIntentos, limpiarIntentos } from "../lib/intentos.mjs";

export async function handler(event) {
  if (event.httpMethod !== "POST") return responder(405, { error: "Método no permitido" });

  const pin = String(cuerpo(event)?.pin ?? "");
  const formato = validarPin(pin);
  if (formato) return responder(400, { error: formato });

  const admin = clienteAdmin();
  const anon = clienteAnon();
  if (!admin || !anon) return responder(503, { error: "Falta configurar Supabase en el servidor." });

  const acceso = claveDePin(pin);
  if (acceso.error) return responder(503, { error: acceso.error });

  const ip = ipDe(event);
  try {
    if (await demasiadosIntentos(admin, ip)) {
      return responder(429, { error: "Demasiados intentos. Espera 15 minutos." });
    }

    const { data: filas, error } = await admin.rpc("buscar_por_pin", { p_pin: pin });
    if (error) return responder(500, { error: textoError(error, "No se pudo comprobar el PIN.") });
    if (!filas || filas.length !== 1) {
      await anotarFallo(admin, ip);
      return responder(401, { error: "PIN incorrecto o usuario inactivo." });
    }

    const { data: sesion, error: authError } = await anon.auth.signInWithPassword({
      email: filas[0].email,
      password: acceso.clave,
    });
    if (authError || !sesion.session) {
      await anotarFallo(admin, ip);
      return responder(401, { error: "PIN incorrecto o usuario inactivo." });
    }

    await limpiarIntentos(admin, ip);
    const { data: empleado, error: empError } = await admin
      .from("empleados")
      .select("id, nombre, puesto, admin, activo")
      .eq("id", filas[0].id)
      .single();
    if (empError || !empleado?.activo) {
      return responder(401, { error: "PIN incorrecto o usuario inactivo." });
    }

    return responder(200, {
      access_token: sesion.session.access_token,
      refresh_token: sesion.session.refresh_token,
      empleado,
    });
  } catch (error) {
    return responder(500, { error: textoError(error, "No se pudo entrar.") });
  }
}
