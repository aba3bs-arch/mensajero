import { avisarCanalNip, esperarPin, estado, entrar, primeraVez, solicitarPin } from "../api.js";
import { nombreSolicitud } from "../../shared/mensajes.js";
import { el } from "../dom.js";
import { tarjetaInstalar } from "../instalar.js";
import { crearVideoMensaje } from "../video-msg.js";
import { TUTORIALES } from "../../shared/tutoriales-chat.js";
import { activarMicrofono } from "../microfono.js";
import { prepararSonido } from "../sonido.js";
import { validarPin, PIN_LONGITUD } from "../../shared/pin.js";

const TECLAS = [
  ["1", "2", "3", "CANCELAR"],
  ["4", "5", "6", "BORRAR"],
  ["7", "8", "9", "ENTRAR"],
  ["", "0", "", ""],
];

export function pantallaPin({ onEntra }) {
  const root = el("section", { class: "pin" });
  const instalar = tarjetaInstalar();
  const leccion = franjaTutoriales();
  const marcaNode = el("div", { class: "pin-marca" }, [
    el("img", { src: "/logo_3b.png", alt: "Las 3B" }),
    el("h1", { text: "3B Mensajería oficial" }),
    el("p", { text: "Abarrotes Las 3B · acceso empleados" }),
  ]);
  const cuerpo = el("div", { class: "pin-cuerpo" });
  root.append(marcaNode, cuerpo, instalar);
  let buffer = "";
  let ocupado = false;
  let modo = "cargando";
  let error = "";
  const alta = { nombre: "", puesto: "Encargado", pin: "" };
  let pedido = "";
  let aviso = "";
  let ticket = "";
  let nipRecibido = "";
  let esperaTimer = 0;

  function quiereLeccion() {
    return modo === "pin" || modo === "solicitud" || modo === "esperando" || modo === "nip" || modo === "sin-servidor";
  }

  function pintar() {
    cuerpo.replaceChildren();

    if (modo === "cargando") {
      cuerpo.append(el("p", { class: "nota", text: "Cargando…" }));
    } else if (modo === "sin-servidor") {
      cuerpo.append(
        el("p", {
          class: "nota",
          text: "No se alcanzó el servidor. En local usa netlify dev. En Netlify revisa las variables de entorno.",
        }),
      );
    } else if (modo === "sin-config") {
      cuerpo.append(
        el("p", {
          class: "nota",
          text:
            error ||
            "Falta conectar Supabase. En Netlify definen VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY y SETUP_SECRET. La guía está en DESPLIEGUE.md.",
        }),
      );
    } else if (modo === "alta") cuerpo.append(formularioAlta());
    else if (modo === "solicitud") cuerpo.append(formularioSolicitud());
    else if (modo === "esperando" || modo === "nip") cuerpo.append(pantallaNip());
    else if (modo === "pin") cuerpo.append(teclado());

    if (quiereLeccion()) root.insertBefore(leccion, instalar);
    else leccion.remove();
  }

  function franjaTutoriales() {
    return el("div", { class: "pin-leccion" }, [
      el("p", { class: "pin-leccion-titulo", text: "Mira cómo entrar" }),
      el(
        "div",
        { class: "pin-tutoriales" },
        TUTORIALES.map((item) =>
          el("article", { class: "burbuja con-video" }, [
            crearVideoMensaje({ src: item.video, poster: item.poster }),
            el("p", { class: "texto", text: item.mensaje }),
          ]),
        ),
      ),
    ]);
  }

  function lcd() {
    const puntos = Array.from({ length: PIN_LONGITUD }, (_, i) => (i < buffer.length ? "●" : "○")).join("");
    return el("div", { class: "lcd", "aria-live": "polite" }, [
      el("span", { class: "lcd-etiqueta", text: "Ingrese su PIN" }),
      el("span", { class: "lcd-puntos", text: puntos }),
    ]);
  }

  function teclado() {
    const panel = el("div", { class: "teclado" }, [
      error ? el("p", { class: "error", role: "alert", text: error }) : null,
      aviso ? el("p", { class: "ayuda aviso-nip", text: aviso }) : null,
      lcd(),
    ]);
    for (const fila of TECLAS) {
      const linea = el("div", { class: "fila-teclas" });
      for (const tecla of fila) {
        if (!tecla) {
          linea.append(el("span", { class: "hueco" }));
          continue;
        }
        const accion = tecla === "CANCELAR" || tecla === "BORRAR" || tecla === "ENTRAR";
        linea.append(
          el("button", {
            type: "button",
            class: accion ? `tecla ${tecla.toLowerCase()}` : "tecla",
            disabled: ocupado,
            onclick: () => pulsar(tecla),
            text: tecla,
          }),
        );
      }
      panel.append(linea);
    }
    panel.append(
      el("button", {
        type: "button",
        class: "secundario solicitar-nip",
        text: "Solicitar NIP",
        onclick: () => {
          error = "";
          modo = "solicitud";
          pintar();
        },
      }),
    );
    return panel;
  }

  function formularioSolicitud() {
    const nombre = el("input", {
      name: "nombre",
      maxlength: "80",
      autocomplete: "name",
      required: true,
      value: pedido,
      placeholder: "Tu nombre",
    });
    nombre.addEventListener("input", () => {
      pedido = nombre.value;
    });
    const form = el("form", { class: "alta" }, [
      error ? el("p", { class: "error", role: "alert", text: error }) : null,
      el("h2", { text: "Solicitar NIP" }),
      el("p", {
        class: "ayuda",
        text: "La solicitud llega a la app del encargado. Cuando te dé el NIP, aparece en este celular. Puedes pedirlo las veces que quieras.",
      }),
      etiqueta("Nombre", nombre),
      el("button", { type: "submit", class: "primario", disabled: ocupado, text: ocupado ? "Enviando…" : "Pedir NIP" }),
      el("button", {
        type: "button",
        class: "secundario",
        text: "Volver",
        onclick: () => {
          error = "";
          modo = "pin";
          pintar();
        },
      }),
    ]);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      pedido = nombre.value;
      if (!nombreSolicitud(pedido)) return fallar("Escribe tu nombre completo.");
      ocupado = true;
      error = "";
      pintar();
      try {
        const nombre = nombreSolicitud(pedido);
        ticket = nuevoTicket();
        nipRecibido = "";
        await solicitarPin(nombre, ticket);
        guardarEspera({ nombre, ticket });
        avisarCanalNip();
        ocupado = false;
        pedido = nombre;
        modo = "esperando";
        pintar();
        vigilarNip();
      } catch (err) {
        ocupado = false;
        fallar(err.message);
      }
    });
    return form;
  }

  function formularioAlta() {
    const nombre = el("input", {
      name: "nombre",
      maxlength: "80",
      autocomplete: "name",
      required: true,
      value: alta.nombre,
    });
    const puesto = el("input", { name: "puesto", maxlength: "40", value: alta.puesto });
    const pin = el("input", {
      name: "pin",
      inputmode: "numeric",
      maxlength: "4",
      autocomplete: "off",
      required: true,
      value: alta.pin,
    });
    for (const [input, key] of [
      [nombre, "nombre"],
      [puesto, "puesto"],
      [pin, "pin"],
    ]) {
      input.addEventListener("input", () => {
        alta[key] = input.value;
      });
    }
    const form = el("form", { class: "alta" }, [
      error ? el("p", { class: "error", role: "alert", text: error }) : null,
      el("h2", { text: "Primer encargado" }),
      el("p", { class: "ayuda", text: "Solo se muestra mientras no hay empleados." }),
      etiqueta("Nombre", nombre),
      etiqueta("Puesto", puesto),
      etiqueta("PIN de 4 dígitos", pin),
      el("button", { type: "submit", class: "primario", disabled: ocupado, text: ocupado ? "Creando…" : "Crear acceso" }),
    ]);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      alta.nombre = nombre.value;
      alta.puesto = puesto.value;
      alta.pin = pin.value;
      const formato = validarPin(pin.value);
      if (!nombre.value.trim()) return fallar("Escribe el nombre.");
      if (formato) return fallar(formato);
      ocupado = true;
      error = "";
      pintar();
      try {
        await primeraVez({
          nombre: alta.nombre.trim(),
          puesto: alta.puesto.trim(),
          pin: alta.pin.trim(),
        });
        modo = "pin";
        buffer = alta.pin.trim();
        await onEntra(buffer);
      } catch (err) {
        ocupado = false;
        if (/Ya hay empleados/.test(err.message)) modo = "pin";
        fallar(err.message);
      }
    });
    return form;
  }

  function pantallaNip() {
    if (modo === "nip" && nipRecibido) {
      return el("div", { class: "alta" }, [
        el("h2", { text: "Tu NIP llegó" }),
        el("p", { class: "ayuda", text: "Ya puedes entrar. También puedes pedirlo otra vez cuando quieras." }),
        el("p", { class: "nip-listo", text: nipRecibido }),
        el("button", {
          type: "button",
          class: "primario",
          disabled: ocupado,
          text: ocupado ? "Entrando…" : "Entrar",
          onclick: () => {
            buffer = nipRecibido;
            intentar();
          },
        }),
      ]);
    }
    return el("div", { class: "alta" }, [
      el("h2", { text: "Solicitud enviada" }),
      el("p", {
        class: "ayuda",
        text: "Ya llegó a la app del encargado. Deja esta pantalla abierta: el NIP va a aparecer aquí.",
      }),
      el("p", { class: "nota", text: "Esperando el NIP…" }),
      el("button", {
        type: "button",
        class: "secundario",
        text: "Volver",
        onclick: () => {
          modo = "pin";
          pintar();
        },
      }),
    ]);
  }

  function nuevoTicket() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  function guardarEspera(valor) {
    try {
      sessionStorage.setItem("nip-espera", JSON.stringify(valor));
    } catch {
      /* El celular no guardó la espera. */
    }
  }

  function leerEspera() {
    try {
      return JSON.parse(sessionStorage.getItem("nip-espera") || "null");
    } catch {
      return null;
    }
  }

  function limpiarEspera() {
    try {
      sessionStorage.removeItem("nip-espera");
    } catch {
      /* Sin almacenamiento. */
    }
  }

  function vigilarNip() {
    if (esperaTimer || !ticket) return;
    esperaTimer = window.setInterval(revisarNip, 3000);
    revisarNip();
  }

  async function revisarNip() {
    if (!ticket || nipRecibido) return;
    try {
      const respuesta = await esperarPin(pedido, ticket);
      if (respuesta.estado !== "listo" || validarPin(respuesta.pin)) return;
      nipRecibido = respuesta.pin;
      window.clearInterval(esperaTimer);
      esperaTimer = 0;
      guardarEspera({ nombre: pedido, ticket, pin: nipRecibido });
      modo = "nip";
      ocupado = false;
      pintar();
    } catch {
      /* Sigue esperando hasta que el encargado lo dé. */
    }
  }

  function restaurarEspera() {
    const guardada = leerEspera();
    if (!guardada?.ticket || !nombreSolicitud(guardada.nombre)) return;
    pedido = nombreSolicitud(guardada.nombre);
    ticket = guardada.ticket;
    if (guardada.pin && !validarPin(guardada.pin)) {
      nipRecibido = guardada.pin;
      modo = "nip";
      return;
    }
    modo = "esperando";
    vigilarNip();
  }

  function etiqueta(texto, campo) {
    return el("label", { class: "campo" }, [el("span", { text: texto }), campo]);
  }

  function fallar(texto) {
    error = texto;
    aviso = "";
    pintar();
  }

  function avisar(texto) {
    aviso = texto;
    error = "";
    pintar();
  }

  async function pulsar(tecla) {
    if (ocupado) return;
    error = "";
    aviso = "";
    if (tecla === "CANCELAR") buffer = "";
    else if (tecla === "BORRAR") buffer = buffer.slice(0, -1);
    else if (tecla === "ENTRAR") return intentar();
    else if (buffer.length < PIN_LONGITUD) buffer += tecla;
    pintar();
    if (buffer.length === PIN_LONGITUD && tecla !== "ENTRAR" && tecla !== "CANCELAR" && tecla !== "BORRAR") {
      await intentar();
    }
  }

  async function intentar() {
    const microfono = activarMicrofono();
    prepararSonido();
    microfono.catch(() => {});
    const formato = validarPin(buffer);
    if (formato) return fallar(formato);
    const pin = buffer;
    ocupado = true;
    pintar();
    try {
      await onEntra(pin);
      limpiarEspera();
      window.clearInterval(esperaTimer);
    } catch (err) {
      buffer = "";
      ocupado = false;
      fallar(err.message || "PIN incorrecto o usuario inactivo.");
    }
  }

  pintar();
  estado()
    .then((data) => {
      if (data.error && data.hayEmpleados == null && data.configurado) {
        modo = "sin-config";
        error = data.error;
      } else if (!data.configurado) modo = "sin-config";
      else if (!data.hayEmpleados) modo = "alta";
      else {
        modo = "pin";
        restaurarEspera();
      }
      pintar();
    })
    .catch(() => {
      modo = "sin-servidor";
      pintar();
    });

  return {
    node: root,
    destroy() {
      window.clearInterval(esperaTimer);
      instalar.limpiar?.();
    },
  };
}

export async function entrarConPin(pin) {
  return entrar(pin);
}
