import { guardarAvatar, quitarAvatar, urlsAvatares } from "../api.js";
import { SONIDOS } from "../../shared/ajustes.js";
import { el } from "../dom.js";
import { prepararFoto } from "../foto.js";
import { guardarSonido, guardarVibrar, leerSonido, leerVibrar } from "../preferencias.js";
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
  const brand = marca(empleado.nombre);
  const sonidos = el("div", { class: "sonidos" });
  let elegido = leerSonido();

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

  vibrar.addEventListener("change", () => guardarVibrar(vibrar.checked));
  pintarSonidos();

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
        el("h2", { text: "Sonido de los avisos" }),
        el("p", { class: "ayuda", text: "Suena cuando llega un mensaje y no estás en ese chat." }),
        sonidos,
        el("label", { class: "check" }, [vibrar, "Vibrar al llegar un mensaje"]),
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

  mostrarFoto().catch(() => {});

  return {
    node: root,
    destroy() {
      brand.detener();
    },
  };
}

function inicialesDe(nombre) {
  const partes = String(nombre || "").trim().split(/\s+/).slice(0, 2);
  return partes.map((parte) => parte[0]?.toUpperCase() || "").join("") || "3B";
}
