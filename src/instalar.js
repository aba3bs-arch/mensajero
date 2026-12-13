import { debeMostrarTarjeta, debeOfrecerApk, debePedirAvisos } from "../shared/avisos.js";
import { el } from "./dom.js";
import { prepararSonido } from "./sonido.js";

export function planInstalacion({ instalada, ios, android, prompt }) {
  if (instalada) return null;
  if (prompt) return "prompt";
  if (ios) return "ios";
  if (android) return "android";
  return null;
}


let promptEvent = null;
const oyentes = new Set();

function avisar() {
  for (const fn of oyentes) fn();
}

export function guardarInstalacion(event) {
  promptEvent = event;
  avisar();
}

export function hayPromptInstalacion() {
  return Boolean(promptEvent);
}

export function alCambiarInstalacion(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}

export async function pedirInstalacion() {
  if (!promptEvent) return false;
  promptEvent.prompt();
  const eleccion = await promptEvent.userChoice;
  promptEvent = null;
  avisar();
  return eleccion?.outcome === "accepted";
}

export function enlaceApk(clase) {
  if (!debeOfrecerApk({ ios: esIos(), enApp: enApp() })) return null;
  return el("a", {
    class: clase,
    href: "/3b-mensajeria.apk",
    text: clase === "boton-instalar" ? "Descargar para Android" : "Descargar",
    title: "Descargar la app para Android",
  });
}

function esIos() {
  const ua = navigator.userAgent || "";
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function enApp() {
  return /3BMensajeriaApp/.test(navigator.userAgent || "");
}

function estaInstalada() {
  return window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
}

function permisoAvisos() {
  if (typeof Notification === "undefined") return "unsupported";
  return Notification.permission;
}

export function tarjetaInstalar() {
  const root = el("section", { class: "instalar" });
  const titulo = el("strong");
  const texto = el("p");
  const pasos = el("ol", { class: "pasos" });
  const acciones = el("div", { class: "instalar-acciones" });
  const descarga = enlaceApk("boton-instalar");
  const instalarBtn = el("button", { type: "button", class: "boton-aviso", text: "Instalar" });
  const avisosBtn = el("button", { type: "button", class: "boton-aviso", text: "Activar sonido" });
  const nota = el("p", { class: "instalar-nota" });
  if (descarga) acciones.append(descarga);
  acciones.append(instalarBtn, avisosBtn);
  root.append(titulo, texto, pasos, acciones, nota);

  const media = window.matchMedia("(display-mode: standalone)");
  const dejar = alCambiarInstalacion(pintar);
  media.addEventListener?.("change", pintar);

  instalarBtn.addEventListener("click", async () => {
    instalarBtn.disabled = true;
    nota.textContent = "";
    const lista = await pedirInstalacion();
    instalarBtn.disabled = false;
    pintar();
    if (!lista) nota.textContent = "Si no se instaló, usa el menú del navegador y elige Instalar aplicación.";
  });

  avisosBtn.addEventListener("click", async () => {
    prepararSonido();
    window.App3B?.pedirPermiso?.();
    avisosBtn.disabled = true;
    try {
      if (typeof Notification !== "undefined") await Notification.requestPermission();
    } catch {
      nota.textContent = "No se pudo pedir el permiso de avisos.";
    }
    avisosBtn.disabled = false;
    pintar();
    nota.textContent = "Listo. Cuando llegue un mensaje, suena.";
  });

  function pintar() {
    const ios = esIos();
    const instalada = estaInstalada();
    const permiso = permisoAvisos();
    const soportado = permiso !== "unsupported";
    const enAplicacion = enApp();
    const ofrecer = debeOfrecerApk({ ios, enApp: enAplicacion });
    const pedir = debePedirAvisos({ permiso, soportado });
    if (!debeMostrarTarjeta({ ios, enApp: enAplicacion, instalada, permiso, soportado })) {
      root.hidden = true;
      return;
    }
    root.hidden = false;
    pasos.replaceChildren();
    if (descarga) descarga.hidden = !ofrecer;
    instalarBtn.hidden = !hayPromptInstalacion() || enAplicacion;
    avisosBtn.hidden = !pedir;
    acciones.hidden = (!descarga || descarga.hidden) && instalarBtn.hidden && avisosBtn.hidden;
    nota.textContent = "";

    if (ofrecer) {
      titulo.textContent = "Descargar en el celular";
      texto.textContent = "Es la app de Android. Al abrir el archivo, permite instalar aplicaciones. El aviso suena cuando llega un mensaje.";
    } else if (ios && !instalada) {
      titulo.textContent = "En el iPhone";
      texto.textContent = "Apple no deja descargar un ejecutable. Agrégala a inicio para oír los mensajes.";
      pasos.append(
        el("li", { text: "Toca Compartir, el cuadrado con la flecha." }),
        el("li", { text: "Elige Agregar a inicio." }),
        el("li", { text: "Ábrela desde el icono y toca Activar sonido." }),
      );
    } else {
      titulo.textContent = "Avisos con sonido";
      texto.textContent =
        permiso === "denied"
          ? "Los avisos están bloqueados. Actívalos en los ajustes del celular. El sonido también se activa al entrar con el PIN."
          : "Cuando llegue un mensaje suena, y el número queda en el icono.";
    }
  }

  pintar();
  root.limpiar = () => {
    dejar();
    media.removeEventListener?.("change", pintar);
  };
  return root;
}

