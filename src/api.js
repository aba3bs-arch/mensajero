import { createClient } from "@supabase/supabase-js";
import { expiraFotoIso, PAGINA } from "../shared/chat.js";

const url = import.meta.env.VITE_SUPABASE_URL || "";
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

export const supabaseConfigurado = url.startsWith("https://") && anon.length > 20;

export const supabase = supabaseConfigurado
  ? createClient(url, anon, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;

const CAMPOS = "id, nombre, puesto, admin, activo";
const CAMPOS_MSG =
  "id, remitente_id, destinatario_id, mensaje, imagen_path, expira_at, creado_at";
const fotos = new Map();

async function leer(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "No se pudo completar la acción.");
  return data;
}

export async function estado() {
  return leer(await fetch("/api/estado"));
}

export async function entrar(pin) {
  const data = await leer(
    await fetch("/api/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ pin }),
    }),
  );
  const { error } = await supabase.auth.setSession({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
  });
  if (error) throw new Error("No se pudo abrir la sesión.");
  return data.empleado;
}

export async function primeraVez(payload) {
  return leer(
    await fetch("/api/bootstrap", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    }),
  );
}

async function tokenActual() {
  const { data } = await supabase.auth.getSession();
  const access = data.session?.access_token;
  if (!access) throw new Error("Sesión vencida. Vuelve a entrar.");
  return access;
}

export async function accionEmpleado(body) {
  return leer(
    await fetch("/api/empleados", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${await tokenActual()}`,
      },
      body: JSON.stringify(body),
    }),
  );
}

export async function miFicha(id) {
  const { data, error } = await supabase.from("empleados").select(CAMPOS).eq("id", id).maybeSingle();
  if (error) throw new Error("No se pudo leer tu ficha.");
  return data;
}

export async function listarEmpleados() {
  const { data, error } = await supabase.from("empleados").select(CAMPOS).order("nombre");
  if (error) throw new Error("No se pudo leer el personal.");
  return data ?? [];
}

export async function resumen() {
  const { data, error } = await supabase.rpc("resumen_chats");
  if (error) throw new Error("No se pudieron cargar los chats.");
  return data ?? [];
}

export async function mensajesDe(clave, yo, antes) {
  let consulta = supabase
    .from("mensajes")
    .select(CAMPOS_MSG)
    .order("creado_at", { ascending: false })
    .limit(PAGINA);
  if (antes) consulta = consulta.lt("creado_at", antes);
  consulta =
    clave === "general"
      ? consulta.is("destinatario_id", null)
      : consulta.or(
          `and(remitente_id.eq.${yo},destinatario_id.eq.${clave}),and(remitente_id.eq.${clave},destinatario_id.eq.${yo})`,
        );
  const { data, error } = await consulta;
  if (error) throw new Error("No se pudieron cargar los mensajes.");
  return (data ?? []).slice().reverse();
}

export async function enviarTexto(yo, clave, texto) {
  const { data, error } = await supabase
    .from("mensajes")
    .insert({
      remitente_id: yo,
      destinatario_id: clave === "general" ? null : clave,
      mensaje: texto,
    })
    .select(CAMPOS_MSG)
    .single();
  if (error) throw new Error("No se pudo enviar el mensaje.");
  return data;
}

export async function enviarFoto(yo, clave, file, caption) {
  const path = `${yo}/${crypto.randomUUID()}.jpg`;
  const subida = await supabase.storage.from("chat-fotos").upload(path, file, {
    contentType: "image/jpeg",
    upsert: false,
  });
  if (subida.error) throw new Error("No se pudo subir la foto.");

  const expira = expiraFotoIso();
  const { data, error } = await supabase
    .from("mensajes")
    .insert({
      remitente_id: yo,
      destinatario_id: clave === "general" ? null : clave,
      mensaje: caption,
      imagen_path: path,
      expira_at: expira,
    })
    .select(CAMPOS_MSG)
    .single();
  if (error) {
    await supabase.storage.from("chat-fotos").remove([path]);
    throw new Error("No se pudo guardar la foto en el chat.");
  }
  return data;
}

export async function enviarAudio(yo, clave, file) {
  const ext = file.type.includes("mp4") ? "mp4" : "webm";
  const path = `${yo}/${crypto.randomUUID()}.${ext}`;
  const subida = await supabase.storage.from("chat-fotos").upload(path, file, {
    contentType: file.type || "audio/webm",
    upsert: false,
  });
  if (subida.error) throw new Error("No se pudo subir la nota de voz.");

  const expira = expiraFotoIso();
  const { data, error } = await supabase
    .from("mensajes")
    .insert({
      remitente_id: yo,
      destinatario_id: clave === "general" ? null : clave,
      mensaje: "Nota de voz",
      imagen_path: path,
      expira_at: expira,
    })
    .select(CAMPOS_MSG)
    .single();
  if (error) {
    await supabase.storage.from("chat-fotos").remove([path]);
    throw new Error("No se pudo guardar la nota de voz.");
  }
  return data;
}

export async function bajarFoto(path) {
  if (!path || !supabase) throw new Error("No se pudo abrir la foto.");
  const { data, error } = await supabase.storage.from("chat-fotos").download(path);
  if (error || !data) throw new Error("No se pudo abrir la foto.");
  return data;
}

export async function urlFoto(path) {
  if (!path || !supabase) return "";
  const cache = fotos.get(path);
  if (cache && cache.hasta > Date.now()) return cache.url;
  const { data, error } = await supabase.storage.from("chat-fotos").createSignedUrl(path, 120);
  if (error || !data?.signedUrl) return "";
  fotos.set(path, { url: data.signedUrl, hasta: Date.now() + 90_000 });
  return data.signedUrl;
}

export async function guardarAvatar(id, file) {
  const path = `${id}/perfil.jpg`;
  const subida = await supabase.storage.from("avatares").upload(path, file, {
    contentType: "image/jpeg",
    upsert: true,
  });
  if (subida.error) throw new Error("No se pudo guardar la foto de perfil.");
  return path;
}

export async function quitarAvatar(id) {
  const { error } = await supabase.storage.from("avatares").remove([`${id}/perfil.jpg`]);
  if (error) throw new Error("No se pudo quitar la foto de perfil.");
}

export async function urlsAvatares(ids) {
  const lista = [...new Set((ids || []).filter(Boolean))];
  if (!lista.length || !supabase) return new Map();
  const { data, error } = await supabase.storage.from("avatares").createSignedUrls(
    lista.map((id) => `${id}/perfil.jpg`),
    3600,
  );
  if (error || !data) return new Map();
  const mapa = new Map();
  data.forEach((item, indice) => {
    if (item?.signedUrl && !item.error) mapa.set(lista[indice], item.signedUrl);
  });
  return mapa;
}

export async function marcarLeido(yo, clave) {
  await supabase.from("lecturas").upsert(
    { usuario_id: yo, chat_clave: clave, leido_hasta: new Date().toISOString() },
    { onConflict: "usuario_id,chat_clave" },
  );
}

async function conSesion(path, body) {
  return leer(
    await fetch(path, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${await tokenActual()}`,
      },
      body: JSON.stringify(body),
    }),
  );
}

export async function borrarMensaje(id) {
  return conSesion("/api/mensajes", { accion: "borrar", id });
}

export async function editarMensaje(id, mensaje) {
  return conSesion("/api/mensajes", { accion: "editar", id, mensaje });
}

export async function solicitarPin(nombre, ticket) {
  return leer(
    await fetch("/api/solicitar-pin", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ nombre, ticket }),
    }),
  );
}

export async function esperarPin(nombre, ticket) {
  return leer(
    await fetch("/api/solicitar-pin", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ accion: "esperar", nombre, ticket }),
    }),
  );
}

export function avisarCanalNip() {
  if (!supabase) return;
  const canal = supabase.channel("solicitudes-nip");
  canal.subscribe((status) => {
    if (status !== "SUBSCRIBED") return;
    canal.send({ type: "broadcast", event: "nip", payload: { hay: true } }).finally(() => {
      window.setTimeout(() => supabase.removeChannel(canal), 1200);
    });
  });
}

export function escucharSolicitudes(alLlegar) {
  if (!supabase) return () => {};
  const canal = supabase
    .channel("solicitudes-nip")
    .on("broadcast", { event: "nip" }, () => alLlegar())
    .subscribe();
  return () => supabase.removeChannel(canal);
}

export async function limpiarExpirados() {
  if (!supabase) return;
  await supabase.rpc("limpiar_expirados");
}

export function escucharMensajes(alInsertar, alBorrar, alEditar) {
  if (!supabase) return () => {};
  const canal = supabase
    .channel(`mensajes-${crypto.randomUUID()}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "mensajes" }, (payload) => {
      alInsertar(payload.new);
    })
    .on("postgres_changes", { event: "DELETE", schema: "public", table: "mensajes" }, (payload) => {
      alBorrar(payload.old);
    })
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "mensajes" }, (payload) => {
      alEditar?.(payload.new);
    })
    .subscribe();
  return () => supabase.removeChannel(canal);
}

export async function cerrarSesion() {
  fotos.clear();
  if (supabase) await supabase.auth.signOut();
}
