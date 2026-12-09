import { esUuid } from "../../shared/chat.js";
import { validarPin } from "../../shared/pin.js";
import { claveDePin } from "./clave.mjs";
import { responder, textoError } from "./http.mjs";

export async function crearEmpleado(admin, body, { forzarAdmin = false } = {}) {
  const nombre = String(body.nombre || "").trim();
  const puesto = String(body.puesto || "Tienda").trim() || "Tienda";
  const pin = String(body.pin || "").trim();
  const esAdmin = forzarAdmin || Boolean(body.admin);
  const formato = validarPin(pin);
  if (!nombre || nombre.length > 80) return responder(400, { error: "Escribe el nombre." });
  if (puesto.length > 40) return responder(400, { error: "El puesto es demasiado largo." });
  if (formato) return responder(400, { error: formato });

  const acceso = claveDePin(pin);
  if (acceso.error) return responder(503, { error: acceso.error });

  const correo = `${crypto.randomUUID()}@staff.3b.internal`;
  const creado = await admin.auth.admin.createUser({
    email: correo,
    password: acceso.clave,
    email_confirm: true,
  });
  if (creado.error || !creado.data.user) {
    return responder(400, { error: "No se pudo crear el acceso." });
  }

  const id = creado.data.user.id;
  const registro = await admin.rpc("registrar_empleado", {
    p_id: id,
    p_nombre: nombre,
    p_puesto: puesto,
    p_admin: esAdmin,
    p_pin: pin,
  });
  if (registro.error) {
    await admin.auth.admin.deleteUser(id);
    return responder(400, { error: textoError(registro.error, "No se pudo guardar el empleado.") });
  }
  return responder(200, { ok: true, id });
}

export async function guardarEmpleado(admin, actor, body) {
  const id = String(body.id || "");
  if (!esUuid(id)) return responder(400, { error: "Empleado no válido." });
  const nombre = String(body.nombre || "").trim();
  const puesto = String(body.puesto || "Tienda").trim() || "Tienda";
  const esAdmin = Boolean(body.admin);
  const activo = Boolean(body.activo);
  const pin = String(body.pin || "").trim();

  if (!nombre || nombre.length > 80) return responder(400, { error: "Escribe el nombre." });
  if (puesto.length > 40) return responder(400, { error: "El puesto es demasiado largo." });
  if (id === actor.id && !activo) {
    return responder(400, { error: "Pide a otro administrador que te desactive." });
  }
  if (pin) {
    const formato = validarPin(pin);
    if (formato) return responder(400, { error: formato });
    const acceso = claveDePin(pin);
    if (acceso.error) return responder(503, { error: acceso.error });
  }

  const { error } = await admin
    .from("empleados")
    .update({ nombre, puesto, admin: esAdmin, activo })
    .eq("id", id);
  if (error) return responder(400, { error: textoError(error, "No se pudo guardar.") });

  if (pin) {
    const acceso = claveDePin(pin);
    const pass = await admin.auth.admin.updateUserById(id, { password: acceso.clave });
    if (pass.error) return responder(400, { error: "No se pudo cambiar el PIN." });
    const hash = await admin.rpc("aplicar_pin", { p_id: id, p_pin: pin });
    if (hash.error) {
      return responder(400, { error: textoError(hash.error, "No se pudo guardar el PIN.") });
    }
  }

  const ban = await admin.auth.admin.updateUserById(id, {
    ban_duration: activo ? "none" : "876000h",
  });
  if (ban.error) {
    return responder(400, {
      error: "El empleado se guardó, pero no se pudo cerrar su acceso anterior.",
    });
  }
  return responder(200, { ok: true });
}

export async function eliminarEmpleado(admin, actor, body) {
  const id = String(body.id || "");
  if (!esUuid(id)) return responder(400, { error: "Empleado no válido." });
  if (id === actor.id) return responder(400, { error: "No puedes eliminarte a ti mismo." });

  const { data: emp, error } = await admin
    .from("empleados")
    .select("id, activo")
    .eq("id", id)
    .maybeSingle();
  if (error || !emp) return responder(404, { error: "Empleado no encontrado." });
  if (emp.activo) return responder(400, { error: "Desactívalo antes de eliminarlo." });

  const { count, error: cuentaError } = await admin
    .from("mensajes")
    .select("id", { count: "exact", head: true })
    .or(`remitente_id.eq.${id},destinatario_id.eq.${id}`);
  if (cuentaError) return responder(500, { error: "No se pudo revisar su historial." });
  if ((count ?? 0) > 0) {
    return responder(400, {
      error: "Tiene mensajes. Déjalo desactivado para conservar el historial.",
    });
  }

  const borrado = await admin.from("empleados").delete().eq("id", id);
  if (borrado.error) {
    return responder(400, { error: textoError(borrado.error, "No se pudo eliminar.") });
  }
  await admin.auth.admin.deleteUser(id);
  return responder(200, { ok: true });
}
