import { esUuid, vistaPrevia } from "./chat.js";

export function totalNoLeidos(filas) {
  return (filas ?? []).reduce((suma, fila) => suma + (Number(fila.no_leidos) || 0), 0);
}

export function textoConteo(total) {
  const n = Math.max(0, Math.floor(Number(total) || 0));
  if (n <= 0) return "Sin mensajes nuevos";
  if (n === 1) return "1 mensaje nuevo";
  if (n > 99) return "99+ mensajes nuevos";
  return `${n} mensajes nuevos`;
}

export function tituloConBadge(total, base = "3B Official") {
  const n = Math.max(0, Math.floor(Number(total) || 0));
  if (n <= 0) return base;
  return `(${n > 99 ? "99+" : n}) ${base}`;
}

export function resumenAviso(filas) {
  const lista = filas ?? [];
  const total = totalNoLeidos(lista);
  const pendientes = lista
    .filter((fila) => Number(fila.no_leidos) > 0)
    .sort((a, b) => (Date.parse(b.ultimo_en || "") || 0) - (Date.parse(a.ultimo_en || "") || 0));
  const reciente = pendientes[0];
  return {
    total,
    titulo: textoConteo(total),
    cuerpo: reciente ? `${reciente.titulo}: ${vistaPrevia(reciente.ultimo_mensaje)}` : "Tienes mensajes sin leer.",
    clave: reciente?.chat_clave || "",
  };
}

export function mensajeEsParaMi(msg, yo) {
  if (!msg || !yo || msg.remitente_id === yo) return false;
  return msg.destinatario_id == null || msg.destinatario_id === yo;
}

export function destinoAviso(clave) {
  if (clave === "admin") return "/#/admin";
  if (clave === "general" || esUuid(clave)) return `/#/chat/${clave}`;
  return "/#/chats";
}

export function avisoDeSolicitud(nombre) {
  const quien = String(nombre || "").trim() || "Alguien";
  return {
    titulo: "Solicitud de NIP",
    cuerpo: `${quien} pidió su NIP.`,
    destino: "/#/admin",
  };
}

export function modoInstalacion({ instalada, ios, hayPrompt }) {
  if (instalada) return "lista";
  if (hayPrompt) return "prompt";
  if (ios) return "ios";
  return "menu";
}

export function textoPermisoAvisos({ permiso, ios, instalada }) {
  if (permiso === "granted") return "Los avisos están activados en este equipo.";
  if (permiso === "denied") return "Los avisos están bloqueados. Actívalos en los ajustes del navegador o del celular.";
  if (permiso === "unsupported") return "Este navegador no muestra avisos del sistema. El sonido sí suena con la app abierta.";
  if (ios && !instalada) return "En el iPhone, agrégala a inicio, ábrela desde el icono y toca Activar avisos.";
  return "Toca Activar avisos y acepta. En Windows salen en el centro de notificaciones; en Android, en la barra.";
}

export function debePedirAvisos({ permiso, soportado }) {
  if (!soportado || permiso === "granted" || permiso === "denied" || permiso === "unsupported") return false;
  return true;
}

export function debeOfrecerApk({ ios, enApp }) {
  return !ios && !enApp;
}

export function debeMostrarTarjeta({ ios, enApp, instalada, permiso, soportado }) {
  if (debeOfrecerApk({ ios, enApp })) return true;
  if (ios && !instalada) return true;
  if (!soportado) return false;
  return permiso !== "granted";
}

export function esNavegadorIncrustado(ua) {
  return /WhatsApp|Instagram|FBAN|FBAV|FB_IAB|Messenger|TikTok|musical_ly|Line\/|Snapchat|MicroMessenger|LinkedInApp/i.test(
    String(ua || ""),
  );
}

export function esSafariDeSistema(ua) {
  const texto = String(ua || "");
  if (/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|GSA\/|OPT\/|Chrome\/|Chromium\/|Edg\//.test(texto)) return false;
  if (esNavegadorIncrustado(texto)) return false;
  return /Safari/.test(texto) && /Version\//.test(texto);
}

export function pasosInstalacionIos({ safari }) {
  const instalar = [
    "Toca Compartir, el cuadrado con la flecha.",
    "Elige Agregar a pantalla de inicio. Si no sale, toca Editar acciones.",
    "Deja activado Abrir como app web y toca Agregar.",
    "Ábrela desde el icono y toca Activar sonido.",
  ];
  if (safari) return instalar;
  return ["Ábrela en Safari.", ...instalar];
}

export function claveDelMensaje(msg, yo) {
  if (!msg || !yo) return "";
  if (msg.destinatario_id == null) return "general";
  return msg.remitente_id === yo ? String(msg.destinatario_id || "") : String(msg.remitente_id || "");
}

export function pantallaVisible({ visibilityState, appEnFondo }) {
  if (appEnFondo) return false;
  return visibilityState === "visible";
}

export function debeMantenerEscucha({ enApp, conSesion }) {
  return Boolean(enApp && conSesion);
}

export function debeSonar({ visible, hash, clave }) {
  if (clave && visible && hash === `#/chat/${clave}`) return false;
  return true;
}

export function debeAvisarConteo({ anterior, actual, listo }) {
  if (!listo) return false;
  return Math.max(0, Math.floor(Number(actual) || 0)) > Math.max(0, Math.floor(Number(anterior) || 0));
}
