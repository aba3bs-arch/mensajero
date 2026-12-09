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

/** Hora de la tienda. El mismo día solo muestra el reloj. */
export function formatHora(iso, ahora = new Date()) {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "";
  const dia = partes(fecha, { year: "numeric", month: "2-digit", day: "2-digit" });
  const hoy = partes(ahora, { year: "numeric", month: "2-digit", day: "2-digit" });
  const hm = partes(fecha, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const reloj = `${hm.hour}:${hm.minute}`;
  const mismoDia = dia.year === hoy.year && dia.month === hoy.month && dia.day === hoy.day;
  if (mismoDia) return reloj;
  const corto = partes(fecha, { day: "numeric", month: "short" });
  return `${corto.day} ${corto.month} ${reloj}`;
}
