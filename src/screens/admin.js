import { empleadoVisible } from "../../shared/admins-aviso.js";
import { accionEmpleado, listarEmpleados, miFicha } from "../api.js";
import { formatHora } from "../../shared/hora.js";
import { sugerirPin, validarPin } from "../../shared/pin.js";
import { el } from "../dom.js";
import { marca, pestanas } from "../ui.js";

export function pantallaAdmin({ empleado, onSalir, onFicha }) {
  const cuerpo = el("div", { class: "admin" });
  const nota = el("p", { class: "nota" });
  const brand = marca(empleado.nombre);
  const root = el("section", { class: "shell" }, [
    el("header", { class: "top" }, [brand.node, pestanas(empleado, "personal", onSalir)]),
    nota,
    cuerpo,
  ]);
  let cancelado = false;

  function campo(etiqueta, valor, max = "80") {
    const input = el("input", { type: "text", value: valor, maxlength: max });
    const label = el("label", { class: "campo" }, [el("span", { text: etiqueta }), input]);
    return { label, input };
  }

  function tarjeta(persona) {
    const nombre = campo("Nombre", persona.nombre);
    const puesto = campo("Puesto", persona.puesto || "Tienda", "40");
    const pin = campo("PIN nuevo", "", "4");
    pin.input.inputMode = "numeric";
    pin.input.placeholder = "Vacío si no cambia";
    const admin = el("input", { type: "checkbox" });
    admin.checked = Boolean(persona.admin);
    const activo = el("input", { type: "checkbox" });
    activo.checked = Boolean(persona.activo);

    return el("details", { class: "persona" }, [
      el("summary", {}, [
        el("strong", { text: persona.nombre }),
        el("span", {
          text: `${persona.puesto || "Tienda"} · ${persona.activo ? "Activo" : "Bloqueado"}${persona.admin ? " · Admin" : ""}`,
        }),
      ]),
      nombre.label,
      puesto.label,
      pin.label,
      el("button", {
        type: "button",
        class: "secundario",
        text: "Sugerir PIN",
        onclick: () => {
          pin.input.value = sugerirPin();
        },
      }),
      el("label", { class: "check" }, [admin, "Es administrador"]),
      el("label", { class: "check" }, [activo, "Puede entrar"]),
      persona.id === empleado.id
        ? null
        : el("button", {
            type: "button",
            class: persona.activo ? "peligro" : "secundario",
            text: persona.activo ? "Bloquear" : "Quitar bloqueo",
            onclick: () => bloquear(persona, !persona.activo),
          }),
      el("div", { class: "acciones" }, [
        el("button", {
          type: "button",
          class: "primario",
          text: "Guardar",
          onclick: () =>
            guardar(persona, {
              nombre: nombre.input.value,
              puesto: puesto.input.value,
              pin: pin.input.value,
              admin: admin.checked,
              activo: activo.checked,
            }),
        }),
        !persona.activo
          ? el("button", {
              type: "button",
              class: "peligro",
              text: "Eliminar",
              onclick: () => eliminar(persona),
            })
          : null,
      ]),
    ]);
  }

  function formularioNuevo() {
    const nombre = campo("Nombre completo", "");
    const puesto = campo("Puesto", "Tienda", "40");
    const pin = campo("PIN", "", "4");
    pin.input.inputMode = "numeric";
    const admin = el("input", { type: "checkbox" });
    const form = el("form", { class: "alta-empleado" }, [
      el("h3", { text: "Nuevo empleado" }),
      nombre.label,
      puesto.label,
      pin.label,
      el("button", {
        type: "button",
        class: "secundario",
        text: "Sugerir PIN",
        onclick: () => {
          pin.input.value = sugerirPin();
        },
      }),
      el("label", { class: "check" }, [admin, "Administrador"]),
      el("button", { type: "submit", class: "primario", text: "Agregar empleado" }),
    ]);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const formato = validarPin(pin.input.value);
      if (!nombre.input.value.trim()) {
        nota.textContent = "Escribe el nombre.";
        return;
      }
      if (formato) {
        nota.textContent = formato;
        return;
      }
      nota.textContent = "";
      try {
        await accionEmpleado({
          accion: "crear",
          nombre: nombre.input.value.trim(),
          puesto: puesto.input.value.trim(),
          pin: pin.input.value.trim(),
          admin: admin.checked,
        });
        await cargar();
      } catch (error) {
        nota.textContent = error.message;
      }
    });
    return form;
  }

  function pintar(gente, solicitudes) {
    const activos = gente.filter((persona) => persona.activo).length;
    const bloqueados = gente.length - activos;
    cuerpo.replaceChildren(
      el("div", { class: "resumen-personal" }, [
        el("h2", { text: "Personal" }),
        el("p", { text: `${activos} activos · ${bloqueados} bloqueados` }),
        el("button", {
          type: "button",
          class: "peligro",
          text: "Borrar todos los mensajes",
          onclick: vaciar,
        }),
      ]),
      solicitudesPanel(solicitudes),
    );
    for (const persona of gente) cuerpo.append(tarjeta(persona));
    cuerpo.append(formularioNuevo());
  }

  function solicitudesPanel(solicitudes) {
    const lista = solicitudes || [];
    const bloque = el("section", { class: "bloque-ajuste" }, [
      el("h2", { text: "Solicitudes de NIP" }),
      el("p", {
        class: "ayuda",
          text: lista.length
            ? "La solicitud llegó a esta app. Al dar el NIP, también le aparece en su celular."
            : "Nadie ha pedido NIP.",
      }),
    ]);
    for (const solicitud of lista) {
      bloque.append(
        el("div", { class: "solicitud" }, [
          el("strong", { text: solicitud.nombre }),
          el("span", { text: formatHora(solicitud.creado_at) || "" }),
          el("button", {
            type: "button",
            class: "primario",
            text: "Dar NIP",
            onclick: () => atender(solicitud.nombre),
          }),
        ]),
      );
    }
    return bloque;
  }

  async function guardar(persona, valores, aviso = "Empleado actualizado.") {
    if (valores.pin.trim()) {
      const formato = validarPin(valores.pin);
      if (formato) {
        nota.textContent = formato;
        return;
      }
    }
    nota.textContent = "";
    try {
      await accionEmpleado({
        accion: "guardar",
        id: persona.id,
        nombre: valores.nombre.trim(),
        puesto: valores.puesto.trim(),
        pin: valores.pin.trim(),
        admin: valores.admin,
        activo: valores.activo,
      });
      if (persona.id === empleado.id) {
        const ficha = await miFicha(empleado.id);
        if (ficha) onFicha(ficha);
      }
      nota.textContent = aviso;
      await cargar();
    } catch (error) {
      nota.textContent = error.message;
    }
  }

  async function bloquear(persona, puedeEntrar) {
    const pregunta = puedeEntrar
      ? `¿Quitar el bloqueo de ${persona.nombre}?`
      : `¿Bloquear a ${persona.nombre}? Ya no podrá entrar con su NIP.`;
    if (!window.confirm(pregunta)) return;
    await guardar(
      persona,
      {
        nombre: persona.nombre,
        puesto: persona.puesto || "Tienda",
        pin: "",
        admin: Boolean(persona.admin),
        activo: puedeEntrar,
      },
      puedeEntrar ? `Se quitó el bloqueo de ${persona.nombre}.` : `${persona.nombre} quedó bloqueado.`,
    );
  }

  async function vaciar() {
    if (!window.confirm("¿Borrar todos los mensajes de todos los chats? No se puede deshacer.")) return;
    nota.textContent = "";
    try {
      await accionEmpleado({ accion: "vaciar" });
      nota.textContent = "Se borraron todos los mensajes.";
    } catch (error) {
      nota.textContent = error.message;
    }
  }

  function textoNip(resultado) {
    if (resultado.bloqueado) {
      return `${resultado.nombre} sigue bloqueado. Su NIP nuevo es ${resultado.pin}. También le llega a su celular. Quítale el bloqueo si debe entrar.`;
    }
    if (resultado.creado) {
      return `Quedó creado el acceso de ${resultado.nombre}. Su NIP es ${resultado.pin}. También le llega a su celular.`;
    }
    return `El NIP de ${resultado.nombre} es ${resultado.pin}. También le llega a su celular.`;
  }

  async function atender(nombre, extra = {}) {
    nota.textContent = "";
    try {
      const resultado = await accionEmpleado({ accion: "atender", nombre, ...extra });
      if (resultado.elegir) {
        nota.textContent = `Hay varias personas llamadas ${nombre}. Elige a quién darle el NIP.`;
        const opciones = el("div", { class: "acciones solicitud-opciones" });
        for (const persona of resultado.opciones || []) {
          opciones.append(
            el("button", {
              type: "button",
              class: "secundario",
              text: `${persona.nombre} · ${persona.puesto || "Tienda"}${persona.activo ? "" : " · Bloqueado"}`,
              onclick: () => atender(nombre, { id: persona.id }),
            }),
          );
        }
        opciones.append(
          el("button", {
            type: "button",
            class: "primario",
            text: "Crear empleado nuevo",
            onclick: () => atender(nombre, { crear: true }),
          }),
        );
        cuerpo.querySelector(".solicitud-opciones")?.remove();
        cuerpo.prepend(opciones);
        return;
      }
      nota.textContent = textoNip(resultado);
      await cargar();
    } catch (error) {
      nota.textContent = error.message;
    }
  }

  async function eliminar(persona) {
    if (!window.confirm(`¿Eliminar a ${persona.nombre}? Solo si no tiene mensajes.`)) return;
    try {
      await accionEmpleado({ accion: "eliminar", id: persona.id });
      await cargar();
    } catch (error) {
      nota.textContent = error.message;
    }
  }

  async function cargar() {
    try {
      const gente = (await listarEmpleados()).filter((persona) => empleadoVisible(empleado, persona));
      let solicitudes = [];
      try {
        const pedido = await accionEmpleado({ accion: "solicitudes" });
        solicitudes = pedido.solicitudes || [];
      } catch {
        solicitudes = [];
      }
      if (cancelado) return;
      pintar(gente, solicitudes);
    } catch (error) {
      nota.textContent = error.message;
    }
  }

  const alPedirNip = () => {
    if (cancelado || (document.activeElement && cuerpo.contains(document.activeElement))) return;
    cargar();
  };
  window.addEventListener("nip-solicitud", alPedirNip);
  cargar();
  return {
    node: root,
    destroy() {
      cancelado = true;
      window.removeEventListener("nip-solicitud", alPedirNip);
      brand.detener();
    },
  };
}
