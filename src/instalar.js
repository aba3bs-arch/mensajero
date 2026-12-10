import { el } from "./dom.js";

const OCULTA = "mensajero-instalacion-oculta";

let aviso = null;
let raiz = null;

export function planInstalacion({ instalada, ios, android, prompt }) {
  if (instalada) return null;
  if (prompt) return "prompt";
  if (ios) return "ios";
  if (android) return "android";
  return null;
}

function instalada() {
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

function plataforma() {
  const nav = window.navigator;
  const ua = nav.userAgent || "";
  const ios = /iPad|iPhone|iPod/.test(ua) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
  return {
    instalada: instalada(),
    ios,
    android: /Android/i.test(ua),
    prompt: Boolean(aviso),
  };
}

function texto(plan) {
  if (plan === "ios") return "En el iPhone: toca Compartir y elige Agregar a inicio.";
  if (plan === "android") return "En Android: abre el menú de Chrome y elige Instalar app.";
  return "Guárdala en la pantalla de inicio.";
}

function ocultar() {
  sessionStorage.setItem(OCULTA, "1");
  raiz?.remove();
  raiz = null;
}

async function instalar() {
  if (!aviso) return;
  aviso.prompt();
  const eleccion = await aviso.userChoice.catch(() => null);
  aviso = null;
  if (eleccion?.outcome === "accepted") ocultar();
  else {
    const app = document.querySelector("#app");
    if (app) montarInstalacion(app);
  }
}

function barra(plan) {
  const acciones = [
    plan === "prompt"
      ? el("button", { type: "button", class: "primario", text: "Instalar", onclick: instalar })
      : null,
    el("button", { type: "button", class: "secundario", text: "Ahora no", onclick: ocultar }),
  ];
  return el("aside", { class: "instalar" }, [
    el("p", { text: texto(plan) }),
    el("div", { class: "acciones" }, acciones),
  ]);
}

export function montarInstalacion(app) {
  raiz?.remove();
  raiz = null;
  if (sessionStorage.getItem(OCULTA) === "1") return;
  const plan = planInstalacion(plataforma());
  if (!plan) return;
  raiz = barra(plan);
  app.append(raiz);
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    if (sessionStorage.getItem(OCULTA) === "1" || instalada()) return;
    event.preventDefault();
    aviso = event;
    const app = document.querySelector("#app");
    if (app) montarInstalacion(app);
  });

  window.addEventListener("appinstalled", () => {
    aviso = null;
    ocultar();
  });
}
