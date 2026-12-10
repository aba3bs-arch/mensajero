const ZONA = "America/Hermosillo";

function partes(fecha, opciones) {
  const mapa = {};
  for (const parte of new Intl.DateTimeFormat("es-MX", {
    timeZone: ZONA,
    ...opciones,
  }).formatToParts(fecha)) {
    if (parte.type !== "literal") mapa[parte.type] = parte.value;
  }
  return mapa;
}

function claveDe(fecha) {
  const dia = partes(fecha, { year: "numeric", month: "2-digit", day: "2-digit" });
  return `${dia.year}-${dia.month}-${dia.day}`;
}

function claveAyer(ahora) {
  const [anio, mes, dia] = claveDe(ahora).split("-").map(Number);
  const previa = new Date(Date.UTC(anio, mes - 1, dia));
  previa.setUTCDate(previa.getUTCDate() - 1);
  const mesTexto = String(previa.getUTCMonth() + 1).padStart(2, "0");
  const diaTexto = String(previa.getUTCDate()).padStart(2, "0");
  return `${previa.getUTCFullYear()}-${mesTexto}-${diaTexto}`;
}

function diasHastaHoy(clave, ahora) {
  const [anio, mes, dia] = clave.split("-").map(Number);
  const [hoyAnio, hoyMes, hoyDia] = claveDe(ahora).split("-").map(Number);
  const desde = Date.UTC(anio, mes - 1, dia);
  const hasta = Date.UTC(hoyAnio, hoyMes - 1, hoyDia);
  return Math.round((hasta - desde) / 86_400_000);
}

function capital(texto) {
  return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : "";
}

/** Reloj de la burbuja, siempre en hora de Hermosillo. */
export function formatReloj(iso) {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "";
  const hm = partes(fecha, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return `${hm.hour}:${hm.minute}`;
}

/** Separador de día: Hoy, Ayer, el nombre del día o la fecha. */
export function formatDia(iso, ahora = new Date()) {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "";
  const clave = claveDe(fecha);
  if (clave === claveDe(ahora)) return "Hoy";
  if (clave === claveAyer(ahora)) return "Ayer";
  const diff = diasHastaHoy(clave, ahora);
  if (diff > 1 && diff < 7) return capital(partes(fecha, { weekday: "long" }).weekday);
  const n = partes(fecha, { day: "numeric", month: "numeric", year: "numeric" });
  return `${n.day}/${n.month}/${n.year}`;
}

/** En la lista: hora si es hoy, y el día si es anterior. */
export function formatHora(iso, ahora = new Date()) {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "";
  if (claveDe(fecha) === claveDe(ahora)) return formatReloj(iso);
  return formatDia(iso, ahora);
}

/** Una marca de día cada vez que cambia la fecha, y el reloj de cada mensaje. */
export function lineasDeFecha(isos, ahora = new Date()) {
  const lineas = [];
  let previo = "";
  for (const iso of isos) {
    const dia = formatDia(iso, ahora);
    lineas.push({ nueva: Boolean(dia) && dia !== previo, dia, reloj: formatReloj(iso) });
    if (dia) previo = dia;
  }
  return lineas;
}
