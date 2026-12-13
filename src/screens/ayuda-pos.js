import { responderPos, SUGERENCIAS } from "../../shared/pos-bot.js";
import { MENSAJE_MAX } from "../../shared/chat.js";
import { el } from "../dom.js";
import { animarAmconnected } from "../amconnected.js";
import { cabeceraChat } from "../ui.js";

const BIENVENIDA =
  "Soy la ayuda del POS de Las 3B. Pregúntame cómo cobrar, el corte, el PIN, turnos, empleados, cubre turnos, CEDIS, compras o un negativo. Uso las guías del punto de venta. No veo las ventas ni la caja.";

export function pantallaAyudaPos() {
  const hilo = el("div", { class: "hilo" });
  const texto = el("input", {
    type: "text",
    maxlength: String(MENSAJE_MAX),
    placeholder: "Pregunta del POS",
    autocomplete: "off",
    enterkeyhint: "send",
  });
  const enviar = el("button", { type: "submit", class: "enviar", title: "Enviar", "aria-label": "Enviar" });
  enviar.innerHTML =
    '<span class="icono" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 11.5 21 3l-7.2 18-2.3-7.5L3 11.5z"/></svg></span>';
  const sugerencias = el(
    "div",
    { class: "sugerencias" },
    SUGERENCIAS.map((item) =>
      el("button", {
        type: "button",
        class: "sugerencia",
        text: item.texto,
        onclick: () => preguntar(item.texto),
      }),
    ),
  );
  const form = el("form", { class: "composer" }, [
    el("div", { class: "composer-linea" }, [el("div", { class: "caja" }, [texto]), enviar]),
  ]);
  const marca = animarAmconnected();
  const root = el("section", { class: "chat" }, [
    cabeceraChat("Ayuda POS", "Guías del punto de venta", marca.node),
    hilo,
    sugerencias,
    form,
  ]);

  function burbuja(mia, cuerpo) {
    const nodo = el("article", { class: mia ? "burbuja propia" : "burbuja" }, [
      mia ? null : el("span", { class: "quien", text: "Ayuda POS" }),
      el("p", { class: "texto", text: cuerpo }),
    ]);
    hilo.append(nodo);
    hilo.scrollTop = hilo.scrollHeight;
  }

  function preguntar(crudo) {
    const pregunta = String(crudo || "").trim();
    if (!pregunta) return;
    burbuja(true, pregunta);
    burbuja(false, responderPos(pregunta).texto);
    texto.value = "";
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    preguntar(texto.value);
  });

  burbuja(false, BIENVENIDA);

  return {
    node: root,
    destroy() {
      marca.detener();
    },
  };
}
