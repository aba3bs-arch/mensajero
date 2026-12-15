export const SONIDOS = [
  { id: "tresb", nombre: "Tres bes", archivo: "/sonidos/tresb.wav" },
  { id: "tienda", nombre: "Tienda", archivo: "/aviso.wav" },
  { id: "campana", nombre: "Campana", archivo: "/sonidos/campana.wav" },
  { id: "caja", nombre: "Caja", archivo: "/sonidos/caja.wav" },
  { id: "manana", nombre: "Mañana", archivo: "/sonidos/manana.wav" },
  { id: "suave", nombre: "Suave", archivo: "/sonidos/suave.wav" },
  { id: "alerta", nombre: "Alerta", archivo: "/sonidos/alerta.wav" },
  { id: "ninguno", nombre: "Silencio", archivo: "" },
];

export const TONOS_LLAMADA = [
  { id: "tresb", nombre: "Llamada 3B", archivo: "/sonidos/llamada-3b.wav" },
  { id: "campana", nombre: "Campana", archivo: "/sonidos/campana.wav" },
  { id: "alerta", nombre: "Alerta", archivo: "/sonidos/alerta.wav" },
  { id: "aviso", nombre: "El de los avisos", archivo: "" },
];

export const TEMAS = [
  { id: "tienda", nombre: "Tienda", fondo: "#f3ead6" },
  { id: "tresb", nombre: "Las 3B", fondo: "#f8e4e2" },
  { id: "campo", nombre: "Campo", fondo: "#e5f0dc" },
  { id: "noche", nombre: "Noche", fondo: "#1b2430" },
  { id: "liso", nombre: "Liso", fondo: "#f7f4ee" },
];

export const SONIDO_DEFECTO = "tresb";
export const AUDIO_SEGUNDOS = 60;

export function sonidoValido(id) {
  return SONIDOS.some((sonido) => sonido.id === id) ? id : SONIDO_DEFECTO;
}

export function archivoSonido(id) {
  return SONIDOS.find((sonido) => sonido.id === sonidoValido(id))?.archivo || "";
}

export const LLAMADA_DEFECTO = "tresb";
export const TEMA_DEFECTO = "tienda";

export function tonoLlamadaValido(id) {
  return TONOS_LLAMADA.some((tono) => tono.id === id) ? id : LLAMADA_DEFECTO;
}

export function archivoLlamada(id, avisoId) {
  const tono = tonoLlamadaValido(id);
  if (tono === "aviso") return archivoSonido(avisoId);
  return TONOS_LLAMADA.find((item) => item.id === tono)?.archivo || "";
}

export function temaValido(id) {
  return TEMAS.some((tema) => tema.id === id) ? id : TEMA_DEFECTO;
}

export function esNotaDeVoz(path) {
  return /\.(webm|mp4|m4a|ogg|mp3|wav)$/i.test(String(path || "").split("?")[0]);
}
