import { el } from "./dom.js";

let alEscape = null;

export function cerrarFoto() {
  document.querySelector(".visor")?.remove();
  if (alEscape) {
    document.removeEventListener("keydown", alEscape);
    alEscape = null;
  }
}

export function abrirFoto(src) {
  if (!src) return;
  cerrarFoto();
  const visor = el("div", { class: "visor", role: "dialog", "aria-modal": "true", "aria-label": "Foto" }, [
    el("button", { type: "button", class: "visor-cerrar", text: "Cerrar", onclick: cerrarFoto }),
    el("img", { src, alt: "Foto" }),
  ]);
  visor.addEventListener("click", (event) => {
    if (event.target === visor) cerrarFoto();
  });
  alEscape = (event) => {
    if (event.key === "Escape") cerrarFoto();
  };
  document.addEventListener("keydown", alEscape);
  document.body.append(visor);
}
