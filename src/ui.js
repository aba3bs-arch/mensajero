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

export function cabeceraChat(titulo, subtitulo, marca, extra) {
  return el("header", { class: "cabecera-chat" }, [
    marca || null,
    el("div", { class: "cabecera-fila" }, [
      el("button", {
        type: "button",
        class: "volver",
        title: "Volver a chats",
        onclick: () => {
          location.hash = "#/chats";
        },
        text: "←",
      }),
      el("div", { class: "titulos" }, [el("h1", { text: titulo }), el("p", { text: subtitulo })]),
      el("div", { class: "acciones-chat" }, [extra || null, enlaceApk("descargar-apk")]),
    ]),
  ]);
}

export function aviso(texto, clase = "aviso") {
  return el("p", { class: clase, role: "status", text: texto });
}
