import { textoDuracion } from "../shared/tutoriales-chat.js";
import { el } from "./dom.js";

const ICONO_PLAY = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M9 7.2v9.6l8.2-4.8z"/></svg>';

export function crearVideoMensaje({ src, poster }) {
  const video = el("video", { src, poster: poster || "", preload: "metadata" });
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  const tiempo = el("span", { class: "video-tiempo", text: "0:08" });
  const avance = el("span");
  const play = el("span", { class: "video-play", "aria-hidden": "true" });
  play.innerHTML = ICONO_PLAY;
  const boton = el(
    "button",
    { type: "button", class: "video-msg", "aria-label": "Reproducir el tutorial" },
    [video, play, tiempo, el("span", { class: "video-progreso" }, [avance])],
  );

  const pintar = () => {
    const total = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 8;
    const enCurso = !video.paused && !video.ended;
    tiempo.textContent = textoDuracion(enCurso ? video.currentTime : total);
    const porcentaje = total ? Math.min(100, (video.currentTime / total) * 100) : 0;
    avance.style.width = `${enCurso || video.currentTime > 0 ? porcentaje : 0}%`;
  };

  video.addEventListener("loadedmetadata", pintar);
  video.addEventListener("timeupdate", pintar);
  video.addEventListener("play", () => {
    boton.classList.add("sonando");
    boton.setAttribute("aria-label", "Pausar el tutorial");
  });
  video.addEventListener("pause", () => {
    boton.classList.remove("sonando");
    boton.setAttribute("aria-label", "Reproducir el tutorial");
    pintar();
  });
  video.addEventListener("ended", () => {
    try {
      video.currentTime = 0;
    } catch {
      /* El video todavía no tiene duración. */
    }
    pintar();
  });
  boton.addEventListener("click", () => {
    document.querySelectorAll(".video-msg video").forEach((otro) => {
      if (otro !== video) otro.pause();
    });
    if (video.paused) {
      const juego = video.play();
      if (juego) juego.catch(() => {});
    } else {
      video.pause();
    }
  });
  return boton;
}
