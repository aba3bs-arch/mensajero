export const SONIDOS = [
  { id: "tienda", nombre: "Tienda", archivo: "/aviso.wav" },
  { id: "suave", nombre: "Suave", archivo: "/sonidos/suave.wav" },
  { id: "alerta", nombre: "Alerta", archivo: "/sonidos/alerta.wav" },
  { id: "ninguno", nombre: "Silencio", archivo: "" },
];

export const SONIDO_DEFECTO = "tienda";
export const AUDIO_SEGUNDOS = 60;

export function sonidoValido(id) {
  return SONIDOS.some((sonido) => sonido.id === id) ? id : SONIDO_DEFECTO;
}

export function archivoSonido(id) {
  return SONIDOS.find((sonido) => sonido.id === sonidoValido(id))?.archivo || "";
}

export function esNotaDeVoz(path) {
  return /\.(webm|mp4|m4a|ogg|mp3|wav)$/i.test(String(path || "").split("?")[0]);
}
