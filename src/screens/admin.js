import { accionEmpleado, listarEmpleados, miFicha } from "../api.js";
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
          text: `${persona.puesto || "Tienda"} · ${persona.activo ? "Activo" : "Inactivo"}${persona.admin ? " · Admin" : ""}`,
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

  function pintar(gente) {
    const activos = gente.filter((persona) => persona.activo).length;
    cuerpo.replaceChildren(
      el("div", { class: "resumen-personal" }, [
        el("h2", { text: "Personal" }),
        el("p", { text: `${activos} activos · ${gente.length - activos} inactivos` }),
      ]),
    );
    for (const persona of gente) cuerpo.append(tarjeta(persona));
    cuerpo.append(formularioNuevo());
  }

  async function guardar(persona, valores) {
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
      nota.textContent = "Empleado actualizado.";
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
      const gente = await listarEmpleados();
      if (cancelado) return;
      pintar(gente);
    } catch (error) {
      nota.textContent = error.message;
    }
  }

  cargar();
  return {
    node: root,
    destroy() {
      cancelado = true;
      brand.detener();
    },
  };
}
