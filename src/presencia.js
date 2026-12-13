import { idsPresentes } from "../shared/presencia.js";

let cliente = null;
let canal = null;
let yo = "";
let ids = new Set();
const oyentes = new Set();

function avisar() {
  for (const fn of oyentes) fn();
}

function publicar(estado) {
  ids = new Set(idsPresentes(estado));
  avisar();
}

export function estaEnLinea(id) {
  return Boolean(id) && id !== yo && ids.has(id);
}

export function cuantosEnLinea(permitidos) {
  let total = 0;
  for (const id of ids) {
    if (id === yo) continue;
    if (permitidos && !permitidos.has(id)) continue;
    total += 1;
  }
  return total;
}

export function alCambiarPresencia(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}

export function conectarPresencia(supabase, id) {
  dejarPresencia();
  if (!supabase || !id) return;
  cliente = supabase;
  yo = id;
  const propio = supabase.channel("presencia", { config: { presence: { key: id } } });
  canal = propio;
  propio.on("presence", { event: "sync" }, () => {
    if (canal === propio) publicar(propio.presenceState());
  });
  propio.subscribe(async (status) => {
    if (canal !== propio || status !== "SUBSCRIBED") return;
    try {
      await propio.track({ en: true });
    } catch {
      /* Sin red el punto se queda apagado. */
    }
  });
}

export function dejarPresencia() {
  const actual = canal;
  const sb = cliente;
  canal = null;
  cliente = null;
  yo = "";
  ids = new Set();
  if (actual && sb) sb.removeChannel(actual);
  avisar();
}
