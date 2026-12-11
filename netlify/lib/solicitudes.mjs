import { createHash } from "node:crypto";
import { nombreSolicitud, ticketSolicitud } from "../../shared/mensajes.js";
import { sugerirPin } from "../../shared/pin.js";
import { responder } from "./http.mjs";
import { crearEmpleado, guardarEmpleado } from "./personal.mjs";

const CUBO = "solicitudes-pin";

function archivoDe(nombre) {
  return `${createHash("sha256").update(nombre.toLowerCase()).digest("hex").slice(0, 32)}.json`;
}

function hashTicket(ticket) {
  return createHash("sha256").update(String(ticket)).digest("hex");
}

async function guardarJson(admin, path, valor) {
  return admin.storage.from(CUBO).upload(path, Buffer.from(JSON.stringify(valor)), {
    upsert: true,
    contentType: "application/json",
    cacheControl: "0",
  });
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
  if (!ticketSolicitud(body?.ticket)) return responder(400, { error: "No se pudo enviar la solicitud a este celular." });
  try {
    await asegurarCubo(admin);
  } catch {
    return responder(500, { error: "No se pudo enviar la solicitud." });
  }
  const path = archivoDe(nombre);
  const previa = await leerArchivo(admin, path);
  const subida = await guardarJson(admin, path, {
    nombre,
    creado_at: new Date().toISOString(),
    veces: (Number(previa?.veces) || 0) + 1,
    ticket: hashTicket(body.ticket),
    atendida: false,
  });
  if (subida.error) return responder(500, { error: "No se pudo enviar la solicitud." });
  return responder(200, {
    ok: true,
    mensaje: "Listo. La solicitud llegó a la app del encargado. El NIP aparecerá en tu celular.",
  });
}

export async function esperarSolicitud(admin, body) {
  const nombre = nombreSolicitud(body?.nombre);
  if (!nombre || !ticketSolicitud(body?.ticket)) return responder(400, { error: "Solicitud no válida." });
  try {
    await asegurarCubo(admin);
  } catch {
    return responder(500, { error: "No se pudo revisar la solicitud." });
  }
  const path = archivoDe(nombre);
  const previa = await leerArchivo(admin, path);
  const pin = String(previa?.pin || "");
  if (!previa || previa.ticket !== hashTicket(body.ticket) || !/^\d{4}$/.test(pin)) {
    return responder(200, { estado: "pendiente" });
  }
  await admin.storage.from(CUBO).remove([path]);
  return responder(200, { estado: "listo", pin });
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
    if (solicitud?.nombre && !solicitud.atendida) {
      solicitudes.push({ nombre: solicitud.nombre, creado_at: solicitud.creado_at, veces: solicitud.veces || 1 });
    }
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
    await publicarPin(admin, nombre, pin);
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
  await publicarPin(admin, nombre, pin);
  return responder(200, { ok: true, pin, nombre, bloqueado: false, creado: true });
}

async function publicarPin(admin, nombre, pin) {
  const path = archivoDe(nombre);
  const previa = await leerArchivo(admin, path);
  await guardarJson(admin, path, {
    nombre: previa?.nombre || nombre,
    creado_at: previa?.creado_at || new Date().toISOString(),
    veces: previa?.veces || 1,
    ticket: previa?.ticket || "",
    pin,
    atendida: true,
  });
}
