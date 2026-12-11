import { createHash } from "node:crypto";
import { nombreSolicitud } from "../../shared/mensajes.js";
import { sugerirPin } from "../../shared/pin.js";
import { responder } from "./http.mjs";
import { crearEmpleado, guardarEmpleado } from "./personal.mjs";

const CUBO = "solicitudes-pin";

function archivoDe(nombre) {
  return `${createHash("sha256").update(nombre.toLowerCase()).digest("hex").slice(0, 32)}.json`;
}

async function asegurarCubo(admin) {
  const { error } = await admin.storage.createBucket(CUBO, { public: false, fileSizeLimit: 4096 });
  if (!error) return;
  const msg = String(error.message || error.error || "");
  const status = String(error.statusCode || error.status || "");
  if (status === "409" || /exist/i.test(msg)) return;
  throw error;
}

async function leerArchivo(admin, path) {
  const { data, error } = await admin.storage.from(CUBO).download(path);
  if (error || !data) return null;
  try {
    return JSON.parse(await data.text());
  } catch {
    return null;
  }
}

export async function crearSolicitud(admin, body) {
  const nombre = nombreSolicitud(body?.nombre);
  if (!nombre) return responder(400, { error: "Escribe tu nombre completo." });
  try {
    await asegurarCubo(admin);
  } catch {
    return responder(500, { error: "No se pudo enviar la solicitud." });
  }
  const path = archivoDe(nombre);
  const previa = await leerArchivo(admin, path);
  const json = JSON.stringify({
    nombre,
    creado_at: new Date().toISOString(),
    veces: (Number(previa?.veces) || 0) + 1,
  });
  const subida = await admin.storage.from(CUBO).upload(path, Buffer.from(json), {
    upsert: true,
    contentType: "application/json",
  });
  if (subida.error) return responder(500, { error: "No se pudo enviar la solicitud." });
  return responder(200, {
    ok: true,
    mensaje: "Listo. Pide el NIP al encargado. Puedes solicitarlo otra vez cuando quieras.",
  });
}

export async function listarSolicitudes(admin) {
  try {
    await asegurarCubo(admin);
  } catch {
    return responder(200, { solicitudes: [] });
  }
  const { data, error } = await admin.storage.from(CUBO).list("", { limit: 100, sortBy: { column: "created_at", order: "desc" } });
  if (error || !data) return responder(200, { solicitudes: [] });
  const solicitudes = [];
  for (const item of data) {
    if (!item?.name?.endsWith(".json")) continue;
    const solicitud = await leerArchivo(admin, item.name);
    if (solicitud?.nombre) solicitudes.push({ nombre: solicitud.nombre, creado_at: solicitud.creado_at, veces: solicitud.veces || 1 });
  }
  solicitudes.sort((a, b) => Date.parse(b.creado_at || "") - Date.parse(a.creado_at || ""));
  return responder(200, { solicitudes });
}

export async function atenderSolicitud(admin, actor, body) {
  const nombre = nombreSolicitud(body?.nombre);
  if (!nombre) return responder(400, { error: "Solicitud no válida." });
  const { data: gente, error } = await admin.from("empleados").select("id, nombre, puesto, admin, activo");
  if (error) return responder(500, { error: "No se pudo leer el personal." });
  const iguales = (gente || []).filter((persona) => persona.nombre.trim().toLowerCase() === nombre.toLowerCase());
  const pin = sugerirPin();
  let elegido = String(body.id || "");
  if (elegido && !iguales.some((persona) => persona.id === elegido)) {
    return responder(400, { error: "Ese empleado no coincide con la solicitud." });
  }
  if (!elegido && !body.crear && iguales.length > 1) {
    return responder(200, {
      elegir: true,
      opciones: iguales.map((persona) => ({
        id: persona.id,
        nombre: persona.nombre,
        puesto: persona.puesto,
        activo: persona.activo,
      })),
    });
  }
  if (!elegido && iguales.length === 1 && !body.crear) elegido = iguales[0].id;

  if (elegido) {
    const persona = iguales.find((item) => item.id === elegido);
    const guardado = await guardarEmpleado(admin, actor, {
      id: elegido,
      nombre: persona.nombre,
      puesto: persona.puesto || "Tienda",
      admin: persona.admin,
      activo: persona.activo,
      pin,
    });
    if (guardado.statusCode !== 200) return guardado;
    await admin.storage.from(CUBO).remove([archivoDe(nombre)]);
    return responder(200, {
      ok: true,
      pin,
      nombre: persona.nombre,
      bloqueado: !persona.activo,
      creado: false,
    });
  }

  const creado = await crearEmpleado(admin, { nombre, puesto: "Tienda", pin, admin: false });
  if (creado.statusCode !== 200) {
    let detalle = "No se pudo crear el acceso.";
    try {
      detalle = JSON.parse(creado.body).error || detalle;
    } catch {
      detalle = "No se pudo crear el acceso.";
    }
    return responder(creado.statusCode, { error: detalle });
  }
  await admin.storage.from(CUBO).remove([archivoDe(nombre)]);
  return responder(200, { ok: true, pin, nombre, bloqueado: false, creado: true });
}
