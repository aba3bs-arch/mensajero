import { el } from "./dom.js";

const ICONO_PLAY =
  '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>';
const ICONO_PAUSA =
  '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>';

function icono(dibujo) {
  const nodo = el("span", { class: "icono", "aria-hidden": "true" });
  nodo.innerHTML = dibujo;
  return nodo;
}

export function crearNotaVoz(src) {
  const audio = el("audio", { src, preload: "auto" });
  const figura = icono(ICONO_PLAY);
  const boton = el("button", {
    type: "button",
    class: "nota-voz",
    "aria-label": "Reproducir nota de voz",
  }, [figura, el("span", { text: "Nota de voz" }), audio]);
  const marcar = (sonando) => {
    figura.innerHTML = sonando ? ICONO_PAUSA : ICONO_PLAY;
    boton.setAttribute("aria-label", sonando ? "Pausar nota de voz" : "Reproducir nota de voz");
    boton.classList.toggle("sonando", sonando);
  };
  audio.addEventListener("play", () => marcar(true));
  audio.addEventListener("pause", () => marcar(false));
  audio.addEventListener("ended", () => {
    try {
      audio.currentTime = 0;
    } catch {
      /* La nota todavía no tiene duración. */
    }
    marcar(false);
  });
  return boton;
}

export function alternarNota(audio, raiz, alError) {
  if (!audio) return;
  if (!audio.paused) {
    audio.pause();
    return;
  }
  raiz?.querySelectorAll("audio").forEach((otro) => {
    if (otro !== audio) otro.pause();
  });
  const juego = audio.play();
  if (juego) juego.catch(() => alError?.());
}
