import { guardarAvatar, quitarAvatar, urlsAvatares } from "../api.js";
import { SONIDOS, TEMAS, TONOS_LLAMADA } from "../../shared/ajustes.js";
import { textoPermisoAvisos } from "../../shared/avisos.js";
import { mostrarAviso } from "../avisos.js";
import { el } from "../dom.js";
import { prepararFoto } from "../foto.js";
import { activarMicrofono, estadoMicrofono, textoMicrofono } from "../microfono.js";
import {
  guardarLlamada,
  guardarSonido,
  guardarTema,
  guardarVibrar,
  leerLlamada,
  leerSonido,
  leerTema,
  leerVibrar,
} from "../preferencias.js";
import { prepararSonido, probarSonido } from "../sonido.js";
import { marca, pestanas } from "../ui.js";

export function pantallaAjustes({ empleado, onSalir }) {
  const nota = el("p", { class: "nota" });
  const foto = el("img", { class: "perfil-foto", alt: "" });
  foto.hidden = true;
  const iniciales = el("span", { class: "perfil-foto iniciales", text: inicialesDe(empleado.nombre) });
  const archivo = el("input", { type: "file", accept: "image/*" });
  const vibrar = el("input", { type: "checkbox" });
  vibrar.checked = leerVibrar();
  const estado = el("p", { class: "estado-microfono", text: "Sin revisar" });
  const brand = marca(empleado.nombre);
  const sonidos = el("div", { class: "sonidos" });
  const llamadas = el("div", { class: "sonidos" });
  const temas = el("div", { class: "temas" });
  const estadoAvisos = el("p", { class: "ayuda" });
  let elegido = leerSonido();
  let llamada = leerLlamada();
  let tema = leerTema();

  function pintarSonidos() {
    sonidos.replaceChildren();
    for (const sonido of SONIDOS) {
      const radio = el("input", { type: "radio", name: "sonido", value: sonido.id });
      radio.checked = sonido.id === elegido;
      radio.addEventListener("change", () => {
        elegido = guardarSonido(sonido.id);
        prepararSonido();
        if (sonido.archivo) probarSonido(sonido.archivo);
      });
      sonidos.append(
        el("div", { class: "sonido" }, [
          el("label", {}, [radio, el("span", { text: sonido.nombre })]),
          sonido.archivo
            ? el("button", {
                type: "button",
                class: "secundario",
                text: "Probar",
                onclick: () => {
                  elegido = guardarSonido(sonido.id);
                  radio.checked = true;
                  probarSonido(sonido.archivo);
                },
              })
            : null,
        ]),
      );
    }
  }

  archivo.addEventListener("change", async () => {
    const file = archivo.files?.[0];
    archivo.value = "";
    if (!file) return;
    nota.textContent = "Guardando foto…";
    try {
      const lista = await prepararFoto(file);
      await guardarAvatar(empleado.id, lista);
      await mostrarFoto();
      nota.textContent = "Foto de perfil guardada.";
    } catch (error) {
      nota.textContent = error.message;
    }
  });

  function pintarLlamadas() {
    llamadas.replaceChildren();
    for (const tono of TONOS_LLAMADA) {
      const radio = el("input", { type: "radio", name: "llamada", value: tono.id });
      radio.checked = tono.id === llamada;
      radio.addEventListener("change", () => {
        llamada = guardarLlamada(tono.id);
        if (tono.archivo) probarSonido(tono.archivo);
        else if (tono.id === "aviso") probarSonido(SONIDOS.find((sonido) => sonido.id === elegido)?.archivo || "");
      });
      llamadas.append(
        el("div", { class: "sonido" }, [
          el("label", {}, [radio, el("span", { text: tono.nombre })]),
          el("button", {
            type: "button",
            class: "secundario",
            text: "Probar",
            onclick: () => {
              llamada = guardarLlamada(tono.id);
              radio.checked = true;
              const archivo = tono.archivo || SONIDOS.find((sonido) => sonido.id === elegido)?.archivo || "";
              probarSonido(archivo);
            },
          }),
        ]),
      );
    }
  }

  function pintarTemas() {
    temas.replaceChildren();
    for (const item of TEMAS) {
      const boton = el("button", {
        type: "button",
        class: item.id === tema ? "tema activo" : "tema",
        text: item.nombre,
      });
      boton.style.background = item.fondo;
      boton.style.color = item.id === "noche" ? "#f6f0e4" : "#1c140f";
      boton.addEventListener("click", () => {
        tema = guardarTema(item.id);
        pintarTemas();
      });
      temas.append(boton);
    }
  }

  function permisoAvisos() {
    if (typeof Notification === "undefined") return "unsupported";
    return Notification.permission;
  }

  function pintarAvisos() {
    const ua = navigator.userAgent || "";
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const instalada = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    estadoAvisos.textContent = textoPermisoAvisos({ permiso: permisoAvisos(), ios, instalada });
  }

  vibrar.addEventListener("change", () => guardarVibrar(vibrar.checked));
  pintarSonidos();
  pintarLlamadas();
  pintarTemas();
  pintarAvisos();

  const root = el("section", { class: "shell" }, [
    el("header", { class: "top" }, [brand.node, pestanas(empleado, "ajustes", onSalir)]),
    el("div", { class: "admin" }, [
      nota,
      el("section", { class: "bloque-ajuste" }, [
        el("h2", { text: "Foto de perfil" }),
        el("div", { class: "perfil" }, [foto, iniciales]),
        el("p", { class: "ayuda", text: `${empleado.nombre} · ${empleado.puesto || "Tienda"}` }),
        el("div", { class: "acciones" }, [
          el("label", { class: "primario archivo-perfil" }, ["Cambiar foto", archivo]),
          el("button", {
            type: "button",
            class: "secundario",
            text: "Quitar",
            onclick: async () => {
              nota.textContent = "";
              try {
                await quitarAvatar(empleado.id);
                foto.hidden = true;
                iniciales.hidden = false;
                nota.textContent = "Se quitó la foto de perfil.";
              } catch (error) {
                nota.textContent = error.message;
              }
            },
          }),
        ]),
      ]),
      el("section", { class: "bloque-ajuste" }, [
        el("h2", { text: "Micrófono" }),
        el("p", {
          class: "ayuda",
          text: "Se activa una vez y se queda en este celular. Sirve para las llamadas y las notas de voz. Si el sistema lo bloqueó, el botón abre Permisos y luego Micrófono.",
        }),
        estado,
        el("button", {
          type: "button",
          class: "primario",
          text: "Activar micrófono",
          onclick: async () => {
            nota.textContent = "Revisando el micrófono…";
            try {
              await activarMicrofono();
              pintarMicrofono("activado");
              nota.textContent = "El micrófono quedó activado.";
            } catch (error) {
              pintarMicrofono("bloqueado");
              nota.textContent = error?.message || "El micrófono sigue bloqueado.";
            }
          },
        }),
      ]),
      el("section", { class: "bloque-ajuste" }, [
        el("h2", { text: "Avisos" }),
        el("p", {
          class: "ayuda",
          text: "En Android suenan aunque la app esté atrás. En el iPhone hay que abrirla desde el icono de inicio. En Windows salen en el centro de notificaciones.",
        }),
        estadoAvisos,
        el("div", { class: "acciones" }, [
          el("button", {
            type: "button",
            class: "primario",
            text: "Activar avisos",
            onclick: async () => {
              prepararSonido();
              window.App3B?.pedirPermiso?.();
              try {
                if (typeof Notification !== "undefined") await Notification.requestPermission();
              } catch {
                estadoAvisos.textContent = "No se pudo pedir el permiso de avisos.";
                return;
              }
              pintarAvisos();
              if (permisoAvisos() === "granted") {
                await mostrarAviso("3B Official", "Los avisos quedaron activados.", "general");
                probarSonido(SONIDOS.find((sonido) => sonido.id === elegido)?.archivo || "");
              }
            },
          }),
        ]),
      ]),
      el("section", { class: "bloque-ajuste" }, [
        el("h2", { text: "Sonido de los avisos" }),
        el("p", { class: "ayuda", text: "Tres bes es el tono de Las 3B: tres campanas, una por cada B. Suena cuando llega un mensaje y no estás en ese chat." }),
        sonidos,
        el("label", { class: "check" }, [vibrar, "Vibrar al llegar un mensaje"]),
      ]),
      el("section", { class: "bloque-ajuste" }, [
        el("h2", { text: "Tono de llamada" }),
        el("p", { class: "ayuda", text: "Llamada 3B repite el motivo de las tres campanas, un poco más largo." }),
        llamadas,
      ]),
      el("section", { class: "bloque-ajuste" }, [
        el("h2", { text: "Fondo del chat" }),
        el("p", { class: "ayuda", text: "El fondo se ve en las conversaciones." }),
        temas,
      ]),
    ]),
  ]);

  async function mostrarFoto() {
    const mapa = await urlsAvatares([empleado.id]);
    const src = mapa.get(empleado.id);
    if (!src) return;
    foto.src = src;
    foto.hidden = false;
    iniciales.hidden = true;
  }

  async function pintarMicrofono(forzado) {
    const actual = forzado || (await estadoMicrofono());
    estado.className = `estado-microfono ${actual}`;
    estado.textContent = textoMicrofono(actual);
  }

  const alVolver = () => {
    if (document.visibilityState === "visible") pintarMicrofono().catch(() => {});
  };
  document.addEventListener("visibilitychange", alVolver);
  mostrarFoto().catch(() => {});
  pintarMicrofono().catch(() => {});

  return {
    node: root,
    destroy() {
      document.removeEventListener("visibilitychange", alVolver);
      brand.detener();
    },
  };
}

function inicialesDe(nombre) {
  const partes = String(nombre || "").trim().split(/\s+/).slice(0, 2);
  return partes.map((parte) => parte[0]?.toUpperCase() || "").join("") || "3B";
}
