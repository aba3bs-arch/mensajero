import { archivoElegido, leerSonido, leerVibrar } from "./preferencias.js";

let audio;

function clip(url) {
  const destino = url || archivoElegido();
  if (!destino || typeof Audio === "undefined") return null;
  if (!audio) audio = new Audio();
  if (!audio.src.endsWith(destino)) audio.src = destino;
  return audio;
}

/** Hay que llamarlo en un toque, si no el celular bloquea el sonido. */
export function prepararSonido() {
  const aviso = clip();
  if (!aviso) return;
  const volumen = aviso.volume;
  aviso.volume = 0;
  const juego = aviso.play();
  if (!juego) return;
  juego
    .then(() => {
      aviso.pause();
      aviso.currentTime = 0;
      aviso.volume = volumen || 1;
    })
    .catch(() => {
      aviso.volume = 1;
    });
}

export function tocarAviso(url) {
  if (leerSonido() !== "ninguno" || url) {
    const aviso = clip(url);
    if (aviso) {
      aviso.volume = 1;
      try {
        aviso.currentTime = 0;
      } catch {
        /* El audio todavía no tiene duración. */
      }
      const juego = aviso.play();
      if (juego) juego.catch(() => {});
    }
  }
  if (leerVibrar()) navigator.vibrate?.(180);
}

export function probarSonido(url) {
  if (!url) return;
  const aviso = clip(url);
  if (!aviso) return;
  aviso.volume = 1;
  try {
    aviso.currentTime = 0;
  } catch {
    /* El audio todavía no tiene duración. */
  }
  const juego = aviso.play();
  if (juego) juego.catch(() => {});
}
