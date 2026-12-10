import { el } from "./dom.js";

export function marca(linea) {
  return el("div", { class: "marca" }, [
    el("img", { src: "/logo_3b.png", alt: "Las 3B", class: "logo" }),
    el("div", { class: "titulos" }, [
      el("h1", { text: "3B Mensajería" }),
      el("p", { text: linea }),
    ]),
  ]);
}

export function pestanas(empleado, activa, onSalir) {
  const botones = [
    el("button", {
      type: "button",
      class: activa === "chats" ? "tab activo" : "tab",
      onclick: () => {
        location.hash = "#/chats";
      },
      text: "Chats",
    }),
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
      class: "salir",
      onclick: onSalir,
      text: "Salir",
    }),
  );
  return el("nav", { class: "pestanas" }, botones);
}

export function cabeceraChat(titulo, subtitulo, marca) {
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
    ]),
  ]);
}

export function aviso(texto, clase = "aviso") {
  return el("p", { class: clase, role: "status", text: texto });
}
