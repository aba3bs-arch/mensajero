import { MENSAJE_MAX } from "../shared/chat.js";
import { el } from "./dom.js";

const HERRAMIENTAS = [
  { id: "resaltar", texto: "Resaltar" },
  { id: "circulo", texto: "Círculo" },
  { id: "recuadro", texto: "Recuadro" },
  { id: "texto", texto: "Texto" },
];

let abierto = null;

export function cerrarEditor() {
  abierto?.cerrar();
}

export function abrirEditorFoto({ src, aqui, nombreAqui, destinos, alEnviar, alCerrar }) {
  cerrarEditor();
  const canvas = el("canvas");
  const ctx = canvas.getContext("2d");
  const aviso = el("p", { class: "editor-aviso" });
  const leyenda = el("input", {
    type: "text",
    maxlength: "80",
    placeholder: "Texto para poner sobre la foto",
    autocomplete: "off",
  });
  const caption = el("input", {
    type: "text",
    maxlength: String(MENSAJE_MAX),
    placeholder: "Mensaje, opcional",
    autocomplete: "off",
  });
  const lista = el("div", { class: "editor-destinos", hidden: true });
  let herramienta = "resaltar";
  let ocupado = false;
  let inicial = null;
  const pila = [];
  let trazo = null;

  function punto(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * canvas.width) / rect.width,
      y: ((event.clientY - rect.top) * canvas.height) / rect.height,
    };
  }

  function recuerdo() {
    if (!canvas.width) return;
    if (pila.length >= 15) pila.shift();
    pila.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
  }

  function restaurar() {
    const ultimo = pila[pila.length - 1] || inicial;
    if (ultimo) ctx.putImageData(ultimo, 0, 0);
  }

  function grosor(base) {
    return Math.max(base, canvas.width / 28);
  }

  function trazoMarca() {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (herramienta === "resaltar") {
      ctx.strokeStyle = "rgba(245, 208, 0, 0.45)";
      ctx.lineWidth = grosor(22);
      return;
    }
    ctx.strokeStyle = "#b80e28";
    ctx.lineWidth = Math.max(4, canvas.width / 140);
  }

  function dibujarForma(desde, hasta) {
    restaurar();
    trazoMarca();
    const ancho = hasta.x - desde.x;
    const alto = hasta.y - desde.y;
    if (herramienta === "circulo") {
      const rx = Math.abs(ancho) / 2;
      const ry = Math.abs(alto) / 2;
      if (rx < 4 && ry < 4) return;
      ctx.beginPath();
      ctx.ellipse(desde.x + ancho / 2, desde.y + alto / 2, Math.max(rx, 4), Math.max(ry, 4), 0, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }
    if (Math.abs(ancho) < 4 && Math.abs(alto) < 4) return;
    ctx.strokeRect(desde.x, desde.y, ancho, alto);
  }

  function ponerTexto(donde) {
    const linea = leyenda.value.trim();
    if (!linea) {
      aviso.textContent = "Escribe el texto y toca la foto.";
      leyenda.focus();
      return;
    }
    aviso.textContent = "";
    recuerdo();
    const tamano = Math.max(22, Math.round(canvas.width / 16));
    ctx.font = `800 ${tamano}px sans-serif`;
    ctx.lineWidth = Math.max(3, tamano / 8);
    ctx.strokeStyle = "#1c140f";
    ctx.fillStyle = "#fff";
    ctx.lineJoin = "round";
    ctx.strokeText(linea, donde.x, donde.y);
    ctx.fillText(linea, donde.x, donde.y);
  }

  function marcarActiva() {
    for (const boton of root.querySelectorAll("[data-herramienta]")) {
      boton.classList.toggle("activo", boton.dataset.herramienta === herramienta);
    }
    leyenda.hidden = herramienta !== "texto";
  }

  async function enviarA(destino) {
    if (ocupado || !canvas.width) return;
    const texto = caption.value.trim();
    if (texto.length > MENSAJE_MAX) {
      aviso.textContent = "El mensaje es demasiado largo.";
      return;
    }
    ocupado = true;
    aviso.textContent = "Enviando…";
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
      if (!blob) throw new Error("No se pudo preparar la foto.");
      if (blob.size > 5 * 1024 * 1024) throw new Error("La foto debe pesar menos de 5 MB.");
      const file = new File([blob], "foto.jpg", { type: "image/jpeg" });
      await alEnviar(file, destino, texto);
      cerrar();
    } catch (error) {
      aviso.textContent = error.message || "No se pudo enviar la foto.";
      ocupado = false;
    }
  }

  function llenarDestinos() {
    lista.replaceChildren();
    const opciones = destinos?.length ? destinos : [{ clave: aqui, nombre: nombreAqui || "Este chat" }];
    for (const destino of opciones) {
      const aquiMismo = destino.clave === aqui;
      lista.append(
        el("button", {
          type: "button",
          class: "editor-destino",
          text: aquiMismo ? `${destino.nombre} · este chat` : destino.nombre,
          onclick: () => enviarA(destino.clave),
        }),
      );
    }
  }

  const herramientas = el(
    "div",
    { class: "editor-tools" },
    HERRAMIENTAS.map((item) =>
      el("button", {
        type: "button",
        class: "editor-tool",
        "data-herramienta": item.id,
        text: item.texto,
        onclick: () => {
          herramienta = item.id;
          marcarActiva();
        },
      }),
    ),
  );

  const root = el("div", { class: "editor", role: "dialog", "aria-modal": "true", "aria-label": "Editar captura" }, [
    el("div", { class: "editor-barra" }, [
      el("button", { type: "button", class: "editor-cerrar", text: "Cerrar", onclick: () => cerrar() }),
      el("strong", { text: "Marca la captura" }),
      el("button", {
        type: "button",
        class: "editor-deshacer",
        text: "Deshacer",
        onclick: () => {
          const previo = pila.pop();
          if (previo) ctx.putImageData(previo, 0, 0);
          else if (inicial) ctx.putImageData(inicial, 0, 0);
        },
      }),
    ]),
    el("div", { class: "editor-lienzo" }, [canvas]),
    aviso,
    herramientas,
    leyenda,
    el("div", { class: "editor-pie" }, [
      caption,
      el("button", {
        type: "button",
        class: "editor-enviar",
        text: "Enviar aquí",
        onclick: () => enviarA(aqui),
      }),
      el("button", {
        type: "button",
        class: "editor-otro",
        text: "Otro chat",
        onclick: () => {
          const oculto = lista.hidden;
          if (oculto) llenarDestinos();
          lista.hidden = !oculto;
        },
      }),
    ]),
    lista,
  ]);

  function cerrar() {
    document.removeEventListener("keydown", alEscape);
    root.remove();
    if (abierto?.root === root) abierto = null;
    alCerrar?.();
  }

  function alEscape(event) {
    if (event.key === "Escape") cerrar();
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (!canvas.width || ocupado) return;
    canvas.setPointerCapture(event.pointerId);
    const donde = punto(event);
    if (herramienta === "texto") {
      ponerTexto(donde);
      return;
    }
    recuerdo();
    trazo = { x: donde.x, y: donde.y, lx: donde.x, ly: donde.y };
    if (herramienta === "resaltar") {
      trazoMarca();
      ctx.beginPath();
      ctx.moveTo(donde.x, donde.y);
      ctx.lineTo(donde.x + 0.1, donde.y);
      ctx.stroke();
    }
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!trazo) return;
    const donde = punto(event);
    if (herramienta === "resaltar") {
      trazoMarca();
      ctx.beginPath();
      ctx.moveTo(trazo.lx, trazo.ly);
      ctx.lineTo(donde.x, donde.y);
      ctx.stroke();
      trazo.lx = donde.x;
      trazo.ly = donde.y;
      return;
    }
    dibujarForma(trazo, donde);
  });
  const soltar = () => {
    trazo = null;
  };
  canvas.addEventListener("pointerup", soltar);
  canvas.addEventListener("pointercancel", soltar);

  const imagen = new Image();
  imagen.onload = () => {
    const escala = Math.min(1, 1600 / Math.max(imagen.width, imagen.height));
    canvas.width = Math.max(1, Math.round(imagen.width * escala));
    canvas.height = Math.max(1, Math.round(imagen.height * escala));
    ctx.drawImage(imagen, 0, 0, canvas.width, canvas.height);
    inicial = ctx.getImageData(0, 0, canvas.width, canvas.height);
  };
  imagen.onerror = () => {
    aviso.textContent = "No se pudo abrir la foto.";
  };
  imagen.src = src;

  document.addEventListener("keydown", alEscape);
  document.body.append(root);
  marcarActiva();
  abierto = { root, cerrar };
}
