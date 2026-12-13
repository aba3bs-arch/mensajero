import { escucharMensajes, limpiarExpirados, listarEmpleados, resumen, urlsAvatares } from "../api.js";
import { chatsVisibles, empleadoVisible } from "../../shared/admins-aviso.js";
import { totalNoLeidos } from "../../shared/avisos.js";
import { esUuid, vistaPrevia } from "../../shared/chat.js";
import { formatHora } from "../../shared/hora.js";
import { textoPresencia } from "../../shared/presencia.js";
import { el } from "../dom.js";
import { alCambiarPresencia, cuantosEnLinea, estaEnLinea } from "../presencia.js";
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
  let permitidos = null;

  function cuentaLinea() {
    return cuantosEnLinea(permitidos);
  }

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
    lista.append(filaAyudaPos());
    if (!orden.length) {
      lista.append(el("p", { class: "vacio", text: "No hay más empleados activos." }));
      return;
    }
    for (const fila of orden) {
      const noLeidos = Number(fila.no_leidos) || 0;
      const avatar = el("span", { class: "avatar" });
      const src = fotos.get(fila.chat_clave);
      const persona = esUuid(fila.chat_clave);
      if (src) avatar.append(el("img", { src, alt: "" }));
      else avatar.textContent = fila.chat_clave === "general" ? "3B" : iniciales(fila.titulo);
      const enGeneral = textoPresencia({ general: true, cuantos: cuentaLinea() });
      lista.append(
        el(
          "button",
          {
            type: "button",
            class: "fila",
            "data-clave": fila.chat_clave,
            onclick: () => {
              location.hash = `#/chat/${fila.chat_clave}`;
            },
          },
          [
            el("span", { class: "avatar-caja" }, [
              avatar,
              persona ? el("span", { class: "punto", hidden: !estaEnLinea(fila.chat_clave) }) : null,
            ]),
            el("span", { class: "fila-cuerpo" }, [
              el("span", { class: "fila-top" }, [
                el("span", { class: "fila-nombre" }, [
                  el("strong", { text: fila.titulo }),
                  persona
                    ? null
                    : el("span", {
                        class: "en-linea-general",
                        hidden: cuentaLinea() === 0,
                        text: enGeneral,
                      }),
                ]),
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
      const [filas, gente] = await Promise.all([resumen(), listarEmpleados().catch(() => null)]);
      if (gente) {
        permitidos = new Set(gente.filter((persona) => empleadoVisible(empleado, persona)).map((persona) => persona.id));
      }
      if (!cancelado) {
        nota.textContent = "";
        pintarFilas(chatsVisibles(filas, empleado.nombre));
      }
    } catch (error) {
      if (!cancelado) nota.textContent = error.message;
    }
  }

  function aplicarPuntos() {
    for (const nodo of lista.querySelectorAll(".fila")) {
      const punto = nodo.querySelector(".punto");
      if (punto) punto.hidden = !estaEnLinea(nodo.dataset.clave);
    }
    const general = lista.querySelector(".en-linea-general");
    if (!general) return;
    const n = cuentaLinea();
    general.hidden = n === 0;
    general.textContent = textoPresencia({ general: true, cuantos: n });
  }

  const dejarPresenciaVista = alCambiarPresencia(aplicarPuntos);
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
      dejarPresenciaVista();
      dejar();
    },
  };
}

function filaAyudaPos() {
  return el(
    "button",
    {
      type: "button",
      class: "fila",
      onclick: () => {
        location.hash = "#/ayuda-pos";
      },
    },
    [
      el("span", { class: "avatar-caja" }, [el("span", { class: "avatar", text: "POS" })]),
      el("span", { class: "fila-cuerpo" }, [
        el("span", { class: "fila-top" }, [el("span", { class: "fila-nombre" }, [el("strong", { text: "Ayuda POS" })])]),
        el("span", { class: "fila-bajo" }, [el("span", { text: "Pregúntame cómo usar el punto de venta" })]),
      ]),
    ],
  );
}

function iniciales(nombre) {
  const partes = String(nombre || "").trim().split(/\s+/).slice(0, 2);
  return partes.map((p) => p[0]?.toUpperCase() || "").join("") || "3B";
}
