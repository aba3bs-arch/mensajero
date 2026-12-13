import { animarAmconnected } from "./amconnected.js";
import { el } from "./dom.js";
import { enlaceApk } from "./instalar.js";

export function marca(linea) {
  const anim = animarAmconnected({ clase: "en-marca" });
  const node = el("div", { class: "marca" }, [
    el("img", { src: "/logo_3b.png", alt: "Las 3B", class: "logo" }),
    el("div", { class: "titulos" }, [
      el("h1", { text: "3B Mensajería" }),
      el("p", { text: linea }),
    ]),
    anim.node,
  ]);
  return { node, detener: () => anim.detener() };
}

export function pestanas(empleado, activa, onSalir) {
  const cuenta = el("span", { class: "cuenta-chats" });
  cuenta.hidden = true;
  const botones = [
    el(
      "button",
      {
        type: "button",
        class: activa === "chats" ? "tab activo" : "tab",
        onclick: () => {
          location.hash = "#/chats";
        },
      },
      ["Chats", cuenta],
    ),
  ];
  if (empleado.admin) {
    botones.push(
      el("button", {
        type: "button",
        class: activa === "personal" ? "tab activo" : "tab",
        onclick: () => {
          location.hash = "#/admin";
        },
        text: "Personal",
      }),
    );
  }
  botones.push(
    el("button", {
      type: "button",
      class: activa === "ajustes" ? "tab activo" : "tab",
      onclick: () => {
        location.hash = "#/ajustes";
      },
      text: "Ajustes",
    }),
  );
  const descarga = enlaceApk("descargar-apk");
  if (descarga) botones.push(descarga);
  botones.push(
    el("button", {
      type: "button",
      class: "salir",
      onclick: onSalir,
      text: "Salir",
    }),
  );
  return el("nav", { class: "pestanas" }, botones);
}

export function ponerCuentaChats(nav, total) {
  const badge = nav?.querySelector(".cuenta-chats");
  if (!badge) return;
  const n = Math.max(0, Math.floor(Number(total) || 0));
  badge.hidden = n === 0;
  badge.textContent = n > 99 ? "99+" : String(n);
}

function botonVolver() {
  const boton = el("button", {
    type: "button",
    class: "volver",
    title: "Volver a chats",
    "aria-label": "Volver a chats",
    onclick: () => {
      location.hash = "#/chats";
    },
  });
  boton.innerHTML =
    '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M14.8 5.2 8 12l6.8 6.8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  return boton;
}

export function cabeceraChat(titulo, subtitulo, marca, extra, enLinea = false) {
  return el("header", { class: "cabecera-chat" }, [
    marca || null,
    el("div", { class: "cabecera-fila" }, [
      botonVolver(),
      el("div", { class: "titulos" }, [
        el("h1", { text: titulo }),
        el("p", { class: enLinea ? "en-linea" : "", text: subtitulo }),
      ]),
      el("div", { class: "acciones-chat" }, [extra || null, enlaceApk("descargar-apk")]),
    ]),
  ]);
}

export function aviso(texto, clase = "aviso") {
  return el("p", { class: clase, role: "status", text: texto });
}
