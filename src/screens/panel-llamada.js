import { el } from "../dom.js";

export function panelLlamada({ contestar, rechazar, colgar, silenciar, altavoz }) {
  const titulo = el("p", { class: "llamada-estado" });
  const nombre = el("h2");
  const detalle = el("p");
  const audio = el("audio");
  audio.autoplay = true;
  audio.setAttribute("playsinline", "");
  const contestarBtn = el("button", { type: "button", class: "primario", text: "Contestar", onclick: contestar });
  const rechazarBtn = el("button", { type: "button", class: "peligro", text: "Rechazar", onclick: rechazar });
  const colgarBtn = el("button", { type: "button", class: "peligro", text: "Colgar", onclick: colgar });
  const silencioBtn = el("button", { type: "button", class: "secundario", text: "Silenciar", onclick: silenciar });
  const altavozBtn = el("button", { type: "button", class: "secundario", text: "Altavoz", onclick: altavoz });
  const acciones = el("div", { class: "acciones" }, [contestarBtn, rechazarBtn, silencioBtn, altavozBtn, colgarBtn]);
  const root = el("section", { class: "llamada" }, [titulo, nombre, detalle, audio, acciones]);
  root.hidden = true;
  let aviso = 0;

  function mostrar(estado) {
    window.clearTimeout(aviso);
    if (!estado || estado.fase === "idle") {
      audio.srcObject = null;
      if (estado?.texto) {
        root.hidden = false;
        titulo.textContent = estado.texto;
        nombre.textContent = "";
        detalle.textContent = "";
        acciones.hidden = true;
        aviso = window.setTimeout(() => {
          root.hidden = true;
        }, 4500);
        return;
      }
      root.hidden = true;
      return;
    }
    root.hidden = false;
    acciones.hidden = false;
    nombre.textContent = estado.nombre || "Empleado";
    if (estado.flujo) {
      audio.srcObject = estado.flujo;
      audio.play?.().catch(() => {});
    }
    const entrante = estado.fase === "entrante";
    const activa = estado.fase === "activa";
    contestarBtn.hidden = !entrante;
    rechazarBtn.hidden = !entrante;
    silencioBtn.hidden = !activa;
    silencioBtn.textContent = estado.silenciado ? "Activar micrófono" : "Silenciar";
    altavozBtn.hidden = !activa;
    altavozBtn.textContent = estado.altavoz ? "Auricular" : "Altavoz";
    colgarBtn.hidden = entrante;
    if (entrante) {
      titulo.textContent = "Te están llamando";
      detalle.textContent = estado.texto || "Contesta para hablar por el micrófono.";
    } else if (estado.fase === "llamando") {
      titulo.textContent = "Llamando…";
      detalle.textContent = estado.texto || "Esperando a que contesten.";
    } else {
      titulo.textContent = "En llamada";
      detalle.textContent = estado.texto || (estado.altavoz ? "Se oye por el altavoz." : "Se oye por el auricular, con menos ruido.");
    }
  }

  return { node: root, mostrar };
}
