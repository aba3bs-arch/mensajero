import { createClient } from "@supabase/supabase-js";
import { FOTO_HORAS, PAGINA } from "../shared/chat.js";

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

  const expira = new Date(Date.now() + FOTO_HORAS * 60 * 60 * 1000).toISOString();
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

export async function urlFoto(path) {
  if (!path || !supabase) return "";
  const cache = fotos.get(path);
  if (cache && cache.hasta > Date.now()) return cache.url;
  const { data, error } = await supabase.storage.from("chat-fotos").createSignedUrl(path, 120);
  if (error || !data?.signedUrl) return "";
  fotos.set(path, { url: data.signedUrl, hasta: Date.now() + 90_000 });
  return data.signedUrl;
}

export async function marcarLeido(yo, clave) {
  await supabase.from("lecturas").upsert(
    { usuario_id: yo, chat_clave: clave, leido_hasta: new Date().toISOString() },
    { onConflict: "usuario_id,chat_clave" },
  );
}

export async function borrarMensaje(id) {
  const { error } = await supabase.rpc("borrar_mensaje", { p_id: id });
  if (error) throw new Error("No se pudo borrar el mensaje.");
}

export async function limpiarExpirados() {
  if (!supabase) return;
  await supabase.rpc("limpiar_expirados");
}

export function escucharMensajes(alInsertar, alBorrar) {
  const canal = supabase
    .channel(`mensajes-${crypto.randomUUID()}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "mensajes" }, (payload) => {
      alInsertar(payload.new);
    })
    .on("postgres_changes", { event: "DELETE", schema: "public", table: "mensajes" }, (payload) => {
      alBorrar(payload.old);
    })
    .subscribe();
  return () => supabase.removeChannel(canal);
}

export async function cerrarSesion() {
  fotos.clear();
  if (supabase) await supabase.auth.signOut();
}
