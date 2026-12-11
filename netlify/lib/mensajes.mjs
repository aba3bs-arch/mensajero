import { esUuid, MENSAJE_MAX } from "../../shared/chat.js";
import { esNotaDeVoz } from "../../shared/ajustes.js";
import { errorAlEditar, mensajeParaGuardar } from "../../shared/mensajes.js";
import { responder } from "./http.mjs";

async function leerMensaje(admin, id) {
  if (!esUuid(id)) return { status: 400, error: "Mensaje no válido." };
  const { data, error } = await admin
    .from("mensajes")
    .select("id, remitente_id, destinatario_id, mensaje, imagen_path, expira_at, creado_at")
    .eq("id", id)
    .maybeSingle();
  if (error) return { status: 500, error: "No se pudo leer el mensaje." };
  if (!data) return { status: 404, error: "Ese mensaje ya no está." };
  return { mensaje: data };
}

async function quitarFotos(admin, paths) {
  const lista = [...new Set(paths.filter(Boolean))];
  for (let i = 0; i < lista.length; i += 100) {
    await admin.storage.from("chat-fotos").remove(lista.slice(i, i + 100));
  }
}

export async function borrarUno(admin, actor, body) {
  const leido = await leerMensaje(admin, String(body.id || ""));
  if (leido.error) return responder(leido.status, { error: leido.error });
  const mensaje = leido.mensaje;
  if (!actor.admin && mensaje.remitente_id !== actor.id) {
    return responder(403, { error: "Solo puedes borrar tus mensajes." });
  }
  await quitarFotos(admin, [mensaje.imagen_path]);
  const { error } = await admin.from("mensajes").delete().eq("id", mensaje.id);
  if (error) return responder(400, { error: "No se pudo borrar el mensaje." });
  return responder(200, { ok: true });
}

export async function editarUno(admin, actor, body) {
  const leido = await leerMensaje(admin, String(body.id || ""));
  if (leido.error) return responder(leido.status, { error: leido.error });
  const actual = leido.mensaje;
  if (actual.remitente_id !== actor.id) {
    return responder(403, { error: "Solo puedes editar tus mensajes." });
  }
  const voz = esNotaDeVoz(actual.imagen_path);
  const fallo = errorAlEditar(body.mensaje, { archivo: Boolean(actual.imagen_path), voz });
  if (fallo) return responder(400, { error: fallo });
  const texto = mensajeParaGuardar(body.mensaje, { voz });
  if (texto.length > MENSAJE_MAX) return responder(400, { error: "El mensaje es demasiado largo." });
  const { data, error } = await admin
    .from("mensajes")
    .update({ mensaje: texto })
    .eq("id", actual.id)
    .select("id, remitente_id, destinatario_id, mensaje, imagen_path, expira_at, creado_at")
    .single();
  if (error) return responder(400, { error: "No se pudo editar el mensaje." });
  return responder(200, { ok: true, mensaje: data });
}

export async function vaciarMensajes(admin) {
  const filas = [];
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await admin.from("mensajes").select("id, imagen_path").range(desde, desde + 999);
    if (error) return responder(500, { error: "No se pudieron leer los mensajes." });
    filas.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  await quitarFotos(admin, filas.map((fila) => fila.imagen_path));
  for (let i = 0; i < filas.length; i += 100) {
    const ids = filas.slice(i, i + 100).map((fila) => fila.id);
    const { error } = await admin.from("mensajes").delete().in("id", ids);
    if (error) return responder(500, { error: "No se pudieron borrar los mensajes." });
  }
  await admin.from("lecturas").delete().not("usuario_id", "is", null);
  return responder(200, { ok: true, borrados: filas.length });
}
