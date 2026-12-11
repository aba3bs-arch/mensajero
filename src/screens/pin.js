import { estado, entrar, primeraVez, solicitarPin } from "../api.js";
import { nombreSolicitud } from "../../shared/mensajes.js";
import { el } from "../dom.js";
import { tarjetaInstalar } from "../instalar.js";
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
  let buffer = "";
  let ocupado = false;
  let modo = "cargando";
  let error = "";
  const alta = { nombre: "", puesto: "Encargado", pin: "" };
  let pedido = "";
  let aviso = "";

  function pintar() {
    root.replaceChildren();
    root.append(
      el("div", { class: "pin-marca" }, [
        el("img", { src: "/logo_3b.png", alt: "Las 3B" }),
        el("h1", { text: "3B Mensajería oficial" }),
        el("p", { text: "Abarrotes Las 3B · acceso empleados" }),
      ]),
    );

    if (modo === "cargando") {
      root.append(el("p", { class: "nota", text: "Cargando…" }), instalar);
      return;
    }
    if (modo === "sin-servidor") {
      root.append(
        el("p", {
          class: "nota",
          text: "No se alcanzó el servidor. En local usa netlify dev. En Netlify revisa las variables de entorno.",
        }),
        instalar,
      );
      return;
    }
    if (modo === "sin-config") {
      root.append(
        el("p", {
          class: "nota",
          text:
            error ||
            "Falta conectar Supabase. En Netlify definen VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY y SETUP_SECRET. La guía está en DESPLIEGUE.md.",
        }),
        instalar,
      );
      return;
    }
    if (modo === "alta") root.append(formularioAlta());
    else if (modo === "solicitud") root.append(formularioSolicitud());
    else if (modo === "pin") root.append(teclado());
    root.append(instalar);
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
        text: "El encargado lo ve en su panel y te lo dice. Puedes pedirlo las veces que quieras, también desde tu celular.",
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
        const respuesta = await solicitarPin(nombreSolicitud(pedido));
        ocupado = false;
        pedido = "";
        modo = "pin";
        avisar(respuesta.mensaje || "Listo. Pide el NIP al encargado. Puedes solicitarlo otra vez cuando quieras.");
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
    prepararSonido();
    const formato = validarPin(buffer);
    if (formato) return fallar(formato);
    const pin = buffer;
    ocupado = true;
    pintar();
    try {
      await onEntra(pin);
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
      else modo = "pin";
      pintar();
    })
    .catch(() => {
      modo = "sin-servidor";
      pintar();
    });

  return {
    node: root,
    destroy() {
      instalar.limpiar?.();
    },
  };
}

export async function entrarConPin(pin) {
  return entrar(pin);
}
