let audio;

function clip() {
  if (typeof Audio === "undefined") return null;
  if (!audio) {
    audio = new Audio("/aviso.wav");
    audio.preload = "auto";
  }
  return audio;
}

/** Hay que llamarlo en un toque, si no el celular bloquea el sonido. */
export function prepararSonido() {
  const aviso = clip();
  if (!aviso) return;
  aviso.volume = 0;
  const juego = aviso.play();
  if (!juego) return;
  juego
    .then(() => {
      aviso.pause();
      aviso.currentTime = 0;
      aviso.volume = 1;
    })
    .catch(() => {
      aviso.volume = 1;
    });
}

export function tocarAviso() {
  const aviso = clip();
  if (!aviso) return;
  aviso.volume = 1;
  try {
    aviso.currentTime = 0;
  } catch {
    /* El audio todavía no tiene duración. */
  }
  const juego = aviso.play();
  if (juego) juego.catch(() => {});
  navigator.vibrate?.(180);
}
