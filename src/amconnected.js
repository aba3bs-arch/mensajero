import { el } from "./dom.js";

export const PALABRA_AMCONNECTED = "amconnected";

export function textoVisible(palabra, indice) {
  const tope = Math.max(0, Math.min(palabra.length, indice | 0));
  return palabra.slice(0, tope);
}

export function animarAmconnected({ pasoMs = 110, clase = "" } = {}) {
  const nodo = el("p", {
    class: clase ? `amconnected escribiendo ${clase}` : "amconnected escribiendo",
    "aria-label": PALABRA_AMCONNECTED,
  });
  const reducido =
    typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let indice = reducido ? PALABRA_AMCONNECTED.length : 0;
  let timer = 0;

  function pintar() {
    nodo.textContent = textoVisible(PALABRA_AMCONNECTED, indice);
    nodo.classList.toggle("escribiendo", indice < PALABRA_AMCONNECTED.length);
  }

  pintar();
  if (!reducido) {
    timer = window.setInterval(() => {
      indice += 1;
      pintar();
      if (indice >= PALABRA_AMCONNECTED.length) window.clearInterval(timer);
    }, pasoMs);
  }

  return {
    node: nodo,
    detener() {
      window.clearInterval(timer);
    },
  };
}
