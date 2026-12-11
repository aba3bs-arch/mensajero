import { escucharMensajes, limpiarExpirados, resumen, urlsAvatares } from "../api.js";
import { totalNoLeidos } from "../../shared/avisos.js";
import { formatHora } from "../../shared/hora.js";
import { vistaPrevia } from "../../shared/chat.js";
import { el } from "../dom.js";
import { tarjetaInstalar } from "../instalar.js";
import { marca, pestanas, ponerCuentaChats } from "../ui.js";

export function pantallaLista({ empleado, onSalir }) {
  const lista = el("div", { class: "lista" });
  const nota = el("p", { class: "nota" });
  const brand = marca(empleado.nombre);
  const tabs = pestanas(empleado, "chats", onSalir);
  const instalar = tarjetaInstalar();
  const root = el("section", { class: "shell" }, [
    el("header", { class: "top" }, [brand.node, tabs]),
    instalar,
    nota,
    lista,
  ]);
  let cancelado = false;
  let timer = 0;

  let generacion = 0;

  async function pintarFilas(filas) {
    const turno = ++generacion;
    const orden = [...filas].sort((a, b) => {
      if (a.chat_clave === "general") return -1;
      if (b.chat_clave === "general") return 1;
      return (Date.parse(b.ultimo_en || "") || 0) - (Date.parse(a.ultimo_en || "") || 0);
    });
    let fotos = new Map();
    try {
      fotos = await urlsAvatares(orden.filter((fila) => fila.chat_clave !== "general").map((fila) => fila.chat_clave));
    } catch {
      fotos = new Map();
    }
    if (cancelado || turno !== generacion) return;
    lista.replaceChildren();
    ponerCuentaChats(tabs, totalNoLeidos(filas));
    if (!orden.length) {
      lista.append(el("p", { class: "vacio", text: "No hay más empleados activos." }));
      return;
    }
    for (const fila of orden) {
      const noLeidos = Number(fila.no_leidos) || 0;
      const avatar = el("span", { class: "avatar" });
      const src = fotos.get(fila.chat_clave);
      if (src) avatar.append(el("img", { src, alt: "" }));
      else avatar.textContent = fila.chat_clave === "general" ? "3B" : iniciales(fila.titulo);
      lista.append(
        el(
          "button",
          {
            type: "button",
            class: "fila",
            onclick: () => {
              location.hash = `#/chat/${fila.chat_clave}`;
            },
          },
          [
            avatar,
            el("span", { class: "fila-cuerpo" }, [
              el("span", { class: "fila-top" }, [
                el("strong", { text: fila.titulo }),
                fila.ultimo_en ? el("time", { text: formatHora(fila.ultimo_en) }) : null,
              ]),
              el("span", { class: "fila-bajo" }, [
                el("span", { text: fila.ultimo_en ? vistaPrevia(fila.ultimo_mensaje) : fila.subtitulo || "Sin mensajes" }),
                noLeidos ? el("span", { class: "badge", text: noLeidos > 99 ? "99+" : String(noLeidos) }) : null,
              ]),
            ]),
          ],
        ),
      );
    }
  }

  async function cargar() {
    try {
      const filas = await resumen();
      if (!cancelado) {
        nota.textContent = "";
        pintarFilas(filas);
      }
    } catch (error) {
      if (!cancelado) nota.textContent = error.message;
    }
  }

  const dejar = escucharMensajes(
    () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(cargar, 250);
    },
    () => cargar(),
    () => cargar(),
  );
  limpiarExpirados().finally(cargar);

  return {
    node: root,
    destroy() {
      cancelado = true;
      instalar.limpiar?.();
      brand.detener();
      window.clearTimeout(timer);
      dejar();
    },
  };
}

function iniciales(nombre) {
  const partes = String(nombre || "").trim().split(/\s+/).slice(0, 2);
  return partes.map((p) => p[0]?.toUpperCase() || "").join("") || "3B";
}
