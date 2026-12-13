import {
  borrarMensaje,
  editarMensaje,
  escucharMensajes,
  enviarAudio,
  enviarFoto,
  enviarTexto,
  bajarFoto,
  listarEmpleados,
  marcarLeido,
  mensajesDe,
  urlFoto,
} from "../api.js";
import { empleadoVisible, esAdminAviso, nombreEnGeneral, puedeResponderles } from "../../shared/admins-aviso.js";
import { esNotaDeVoz } from "../../shared/ajustes.js";
import { errorAlEditar, mensajeParaGuardar, opcionesDeMensaje } from "../../shared/mensajes.js";
import { MENSAJE_MAX, PAGINA, claveChatValida, destinosDeCopia, perteneceAlChat } from "../../shared/chat.js";
import { leerCita, mensajeConCita } from "../../shared/cita.js";
import { esSoloEmoji } from "../../shared/formato.js";
import { textoPresencia } from "../../shared/presencia.js";
import { crearGrabacion } from "../audio.js";
import { alternarNota, crearNotaVoz } from "../nota-voz.js";
import { crearVideoMensaje } from "../video-msg.js";
import { conTutoriales } from "../../shared/tutoriales-chat.js";
import { formatReloj, lineasDeFecha } from "../../shared/hora.js";
import { EMOJIS } from "../emojis.js";
import { abrirEditorFoto, cerrarEditor } from "../editor-foto.js";
import { opcionesFoto, prepararFoto } from "../foto.js";
import { nodoTexto } from "../texto.js";
import { el } from "../dom.js";
import { animarAmconnected } from "../amconnected.js";
import { alCambiarPresencia, cuantosEnLinea, estaEnLinea } from "../presencia.js";
import { cabeceraChat } from "../ui.js";
import { abrirFoto, cerrarFoto } from "../visor.js";

export function pantallaChat({ empleado, clave, onLlamar }) {
  if (!claveChatValida(clave)) {
    location.hash = "#/chats";
    return { node: el("section"), destroy() {} };
  }

  const hilo = el("div", { class: "hilo" });
  hilo.addEventListener("scroll", () => cerrarMenu(), { passive: true });
  const nota = el("p", { class: "nota" });
  const texto = el("input", {
    type: "text",
    maxlength: String(MENSAJE_MAX),
    placeholder: "Mensaje",
    autocomplete: "off",
    enterkeyhint: "send",
  });
  const camara = el("input", opcionesFoto(true));
  const archivo = el("input", opcionesFoto(false));
  const enviar = el("button", { type: "submit", class: "enviar", title: "Enviar", "aria-label": "Enviar" });
  enviar.append(icono(ICONO_ENVIAR));
  const vozBtn = el("button", {
    type: "button",
    class: "adjuntar voz",
    title: "Grabar una nota de voz. Se borra en 24 h",
    "aria-label": "Nota de voz",
  });
  vozBtn.append(icono(ICONO_VOZ));
  const emojiBtn = el("button", {
    type: "button",
    class: "adjuntar",
    title: "Emojis",
    "aria-label": "Emojis",
  });
  emojiBtn.append(icono(ICONO_EMOJI));
  const panelEmojis = el("div", { class: "emojis", hidden: true }, [
    el("p", { class: "pista-formato", text: '*negrita*   "amarillo"   _cursiva_   ~tachado~' }),
    ...EMOJIS.map((signo) =>
      el("button", {
        type: "button",
        class: "emoji",
        text: signo,
        onpointerdown: (event) => event.preventDefault(),
        onclick: () => insertarEnMensaje(signo),
      }),
    ),
  ]);
  const masBtn = el("button", {
    type: "button",
    class: "adjuntar mas-opciones",
    title: "Cámara, foto y nota de voz",
    "aria-label": "Más",
    "aria-expanded": "false",
  });
  masBtn.append(icono(ICONO_MAS));
  const iconos = el("div", { class: "composer-iconos", hidden: true }, [
    el("label", { class: "adjuntar camara", title: "Tomar foto con la cámara. Se borra en 24 h", "aria-label": "Cámara" }, [
      icono(ICONO_CAMARA),
      camara,
    ]),
    el("label", { class: "adjuntar", title: "Elegir una foto de la galería. Se borra en 24 h", "aria-label": "Foto" }, [
      icono(ICONO_FOTO),
      archivo,
    ]),
    vozBtn,
  ]);
  const citaBar = el("div", { class: "cita-pendiente", hidden: true });
  const form = el("form", { class: "composer" }, [
    citaBar,
    el("div", { class: "composer-linea" }, [masBtn, el("div", { class: "caja" }, [texto]), emojiBtn, enviar]),
    panelEmojis,
    iconos,
  ]);
  const cabecera = el("div", { class: "cabecera-slot" });
  const marca = animarAmconnected();
  const root = el("section", { class: "chat" }, [cabecera, nota, hilo, form]);

  let mensajes = [];
  let nombres = new Map([[empleado.id, empleado.nombre]]);
  let titulo = clave === "general" ? "Chat general" : "Chat";
  let puestoOtro = "Tienda";
  let hayMas = false;
  let ocupado = false;
  let cancelado = false;
  let gente = [];
  let respondiendo = null;
  let editandoId = "";
  let borrador = "";

  function idsVisibles() {
    return new Set(gente.map((persona) => persona.id));
  }

  function enLineaGeneral() {
    return cuantosEnLinea(idsVisibles());
  }

  function fichaRemitente(msg) {
    return {
      yo: empleado,
      remitenteId: msg.remitente_id,
      nombreRemitente: nombres.get(msg.remitente_id) || "",
    };
  }

  function puedeContestar(msg) {
    if (msg.tutorial) return false;
    return puedeResponderles(fichaRemitente(msg));
  }

  function nombreVisible(msg) {
    return nombreEnGeneral(fichaRemitente(msg));
  }

  async function tomarGente() {
    const lista = await listarEmpleados();
    return lista.filter((persona) => empleadoVisible(empleado, persona));
  }

  function subtituloActual() {
    if (clave === "general") return textoPresencia({ general: true, cuantos: enLineaGeneral() });
    return textoPresencia({ general: false, enLinea: estaEnLinea(clave), puesto: puestoOtro });
  }

  function pintarCabecera() {
    const llamar =
      clave === "general"
        ? null
        : el("button", {
            type: "button",
            class: "llamar",
            text: "Llamar",
            onclick: () => onLlamar?.({ id: clave, nombre: titulo }),
          });
    const conectado = clave === "general" ? enLineaGeneral() > 0 : estaEnLinea(clave);
    cabecera.replaceChildren(cabeceraChat(titulo, subtituloActual(), marca.node, llamar, conectado));
  }

  const dejarMarcaPresencia = alCambiarPresencia(() => {
    if (!cancelado) pintarCabecera();
  });

  function tutorialVisto() {
    try {
      return localStorage.getItem("3b-tutorial-visto-2") === "1";
    } catch {
      return true;
    }
  }

  function marcarTutorialVisto() {
    try {
      localStorage.setItem("3b-tutorial-visto-2", "1");
    } catch {
      /* El celular no guardó que ya vio el tutorial. */
    }
  }

  function alFinalSiHaceFalta(forzar) {
    const cerca = hilo.scrollHeight - hilo.scrollTop - hilo.clientHeight < 120;
    if (forzar || cerca) hilo.scrollTop = hilo.scrollHeight;
  }

  async function pintar() {
    cerrarMenu();
    const previo = hilo.scrollHeight;
    const anclado = hilo.scrollTop;
    hilo.replaceChildren();
    if (hayMas) {
      hilo.append(
        el("button", {
          type: "button",
          class: "mas",
          text: "Mensajes anteriores",
          onclick: () => cargarAnteriores(),
        }),
      );
    }
    const visibles = conTutoriales(clave, mensajes);
    const lineas = lineasDeFecha(visibles.map((msg) => msg.creado_at));
    for (let i = 0; i < visibles.length; i += 1) {
      const marcaDia = visibles[i].tutorial && !visibles[i - 1]?.tutorial ? "Así se usa el chat" : lineas[i].nueva ? lineas[i].dia : "";
      if (marcaDia) hilo.append(el("p", { class: "separador-dia", text: marcaDia }));
      hilo.append(await burbuja(visibles[i]));
    }
    if (!visibles.length) {
      hilo.append(
        el("p", {
          class: "vacio",
          text: clave === "general" ? "Aún no hay mensajes en el chat general." : "Chat privado vacío.",
        }),
      );
    }
    if (anclado === 0 && previo > 0 && hayMas) {
      hilo.scrollTop = hilo.scrollHeight - previo;
    }
  }

  function pintarCita() {
    citaBar.hidden = !respondiendo;
    citaBar.replaceChildren();
    if (!respondiendo) return;
    citaBar.append(
      el("div", {}, [
        el("strong", { text: respondiendo.nombre }),
        el("p", { text: respondiendo.texto || "Mensaje" }),
      ]),
      el("button", {
        type: "button",
        class: "cita-quitar",
        text: "×",
        title: "Cancelar respuesta",
        "aria-label": "Cancelar respuesta",
        onclick: () => {
          respondiendo = null;
          pintarCita();
        },
      }),
    );
  }

  function textoCitado(msg) {
    if (esNotaDeVoz(msg.imagen_path)) return "Nota de voz";
    const escrita = String(msg.mensaje || "").trim();
    const previa = leerCita(escrita);
    const base = (previa ? previa.respuesta : escrita).trim();
    if (msg.imagen_path && !base) return "Foto";
    return base || "Mensaje";
  }

  function responderA(msg) {
    if (!puedeContestar(msg)) return;
    const propio = msg.remitente_id === empleado.id;
    respondiendo = {
      nombre: propio ? empleado.nombre : nombreVisible(msg),
      texto: textoCitado(msg),
    };
    pintarCita();
    texto.focus();
  }

  function envolverDeslizable(msg, articulo) {
    const fila = el("div", { class: "deslizable" });
    fila.append(
      el("div", { class: "pista-gesto" }, [
        el("span", { class: "pista-responder", text: "Responder" }),
        el("span", { class: "pista-reenviar", text: "Responder" }),
      ]),
      articulo,
    );
    let origenX = 0;
    let origenY = 0;
    let dx = 0;
    let horizontal = false;
    let activo = false;
    let arrastro = false;
    let objetivo = null;
    let esperaMenu = 0;
    const limpiarEspera = () => {
      if (!esperaMenu) return;
      window.clearTimeout(esperaMenu);
      esperaMenu = 0;
    };
    articulo.addEventListener("pointerdown", (event) => {
      if (event.button != null && event.button !== 0) return;
      if (event.target.closest("button, a, audio, input, textarea") && !event.target.closest(".abrir-foto, .nota-voz")) return;
      origenX = event.clientX;
      origenY = event.clientY;
      dx = 0;
      horizontal = false;
      activo = true;
      arrastro = false;
      objetivo = event.target;
      limpiarEspera();
      if (articulo.querySelector(".nota-voz")) {
        esperaMenu = window.setTimeout(() => {
          esperaMenu = 0;
          arrastro = true;
          abrirMenu(msg, articulo);
        }, 450);
      }
    });
    articulo.addEventListener("pointermove", (event) => {
      if (!activo) return;
      const mx = event.clientX - origenX;
      const my = event.clientY - origenY;
      if (!horizontal) {
        if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
        limpiarEspera();
        if (Math.abs(my) > Math.abs(mx)) {
          activo = false;
          return;
        }
        horizontal = true;
        arrastro = true;
        articulo.setPointerCapture?.(event.pointerId);
      }
      dx = Math.max(-110, Math.min(110, mx));
      articulo.style.transform = `translateX(${dx}px)`;
      fila.classList.toggle("hacia-responder", dx > 28);
      fila.classList.toggle("hacia-reenviar", dx < -28);
    });
    const soltar = () => {
      limpiarEspera();
      if (!activo && !horizontal) return;
      const toque = !arrastro && Math.abs(dx) < 16;
      const notaVoz = articulo.querySelector(".nota-voz audio");
      if (Math.abs(dx) > 72 && puedeContestar(msg)) responderA(msg);
      else if (toque && msg.tutorial) {
        /* El tutorial se reproduce con su botón. */
      } else if (toque && notaVoz && objetivo && !objetivo.closest("input, textarea, a")) {
        alternarNota(notaVoz, root, () => {
          nota.textContent = "No se pudo reproducir la nota.";
        });
      } else if (toque && objetivo && !objetivo.closest(".abrir-foto, audio, input, textarea, a, button")) abrirMenu(msg, articulo);
      articulo.style.transform = "";
      fila.classList.remove("hacia-responder", "hacia-reenviar");
      activo = false;
      horizontal = false;
      dx = 0;
    };
    articulo.addEventListener("pointerup", soltar);
    articulo.addEventListener("pointercancel", soltar);
    articulo.addEventListener(
      "click",
      (event) => {
        if (!arrastro) return;
        event.preventDefault();
        event.stopPropagation();
        arrastro = false;
      },
      true,
    );
    return fila;
  }

  async function burbuja(msg) {
    const propio = msg.remitente_id === empleado.id;
    const cuerpo = [];
    const escrito = String(msg.mensaje || "").trim();
    let citada = leerCita(escrito);
    if (citada && !esAdminAviso(empleado.nombre) && esAdminAviso(citada.nombre)) {
      citada = { ...citada, nombre: "Aviso" };
    }
    const visible = (citada ? citada.respuesta : escrito).trim();
    const voz = esNotaDeVoz(msg.imagen_path);
    if (msg.video) {
      cuerpo.push(crearVideoMensaje({ src: msg.video, poster: msg.poster }));
    } else if (msg.imagen_path) {
      const src = await urlFoto(msg.imagen_path);
      if (src && voz) {
        cuerpo.push(crearNotaVoz(src));
        cuerpo.push(el("span", { class: "caduca", text: "Nota de voz · 24 h" }));
      } else if (src) {
        cuerpo.push(
          el("button", { type: "button", class: "abrir-foto", title: "Ver la foto", onclick: () => abrirFoto(src) }, [
            el("img", { src, alt: "Foto" }),
          ]),
        );
        cuerpo.push(el("span", { class: "caduca", text: "Foto temporal · 24 h" }));
      }
    }
    if (citada && editandoId !== msg.id) {
      cuerpo.push(
        el("div", { class: "cita" }, [
          el("strong", { text: citada.nombre }),
          el("span", { text: citada.texto || "Mensaje" }),
        ]),
      );
    }
    if (editandoId !== msg.id && visible && !(voz && visible === "Nota de voz")) {
      cuerpo.push(nodoTexto(visible));
    }
    if (!propio && clave === "general") {
      cuerpo.unshift(el("span", { class: "quien", text: msg.tutorial ? "3B" : nombreVisible(msg) }));
    }
    if (editandoId === msg.id) {
      const editor = el("input", {
        class: "edicion",
        type: "text",
        maxlength: String(MENSAJE_MAX),
        value: borrador,
      });
      editor.addEventListener("input", () => {
        borrador = editor.value;
      });
      editor.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          guardarEdicion(msg);
        }
      });
      cuerpo.push(editor);
      cuerpo.push(
        el("div", { class: "acciones-msg" }, [
          el("button", { type: "button", class: "editar", text: "Guardar", onclick: () => guardarEdicion(msg) }),
          el("button", {
            type: "button",
            class: "borrar",
            text: "Cancelar",
            onclick: () => {
              editandoId = "";
              pintar();
            },
          }),
        ]),
      );
    }
    if (!msg.tutorial) cuerpo.push(el("time", { datetime: msg.creado_at, text: formatReloj(msg.creado_at) }));
    const solo = !msg.imagen_path && !msg.video && !voz && !citada && esSoloEmoji(visible);
    const clase = [propio ? "burbuja propia" : "burbuja", msg.video ? "con-video" : "", solo ? "solo-emoji" : ""].filter(Boolean).join(" ");
    return envolverDeslizable(msg, el("article", { class: clase }, cuerpo));
  }

  let menuAbierto = null;

  function cerrarMenu() {
    menuAbierto?.remove();
    menuAbierto = null;
    document.removeEventListener("pointerdown", alPulsarFuera);
    document.removeEventListener("keydown", alEscapeMenu);
  }

  function alPulsarFuera(event) {
    if (event.target.closest(".menu-msg")) return;
    cerrarMenu();
  }

  function alEscapeMenu(event) {
    if (event.key === "Escape") cerrarMenu();
  }

  function empezarEdicion(msg) {
    editandoId = msg.id;
    const escritoMsg = String(msg.mensaje || "").trim();
    const previa = leerCita(escritoMsg);
    const base = previa ? previa.respuesta : escritoMsg;
    borrador = esNotaDeVoz(msg.imagen_path) && base.trim() === "Nota de voz" ? "" : base;
    pintar().then(() => root.querySelector(".edicion")?.focus());
  }

  function abrirMenu(msg, articulo) {
    if (msg.tutorial || editandoId === msg.id) return;
    cerrarMenu();
    const acciones = {
      Responder: () => responderA(msg),
      Editar: () => empezarEdicion(msg),
      Borrar: () => quitarMensaje(msg),
      Reenviar: () => pedirCopia(msg),
    };
    const opciones = opcionesDeMensaje(msg, empleado.id, empleado.admin, { responder: puedeContestar(msg) }).map((texto) => ({
      texto,
      peligro: texto === "Borrar",
      accion: acciones[texto],
    }));
    const menu = el(
      "div",
      { class: "menu-msg", role: "menu" },
      opciones.map((opcion) =>
        el("button", {
          type: "button",
          class: opcion.peligro ? "peligro" : "",
          role: "menuitem",
          text: opcion.texto,
          onclick: () => {
            cerrarMenu();
            opcion.accion();
          },
        }),
      ),
    );
    document.body.append(menu);
    const rect = articulo.getBoundingClientRect();
    const ancho = menu.offsetWidth;
    const alto = menu.offsetHeight;
    let arriba = rect.bottom + 6;
    if (arriba + alto > window.innerHeight - 8) arriba = Math.max(8, rect.top - alto - 6);
    let izquierda = rect.left;
    if (izquierda + ancho > window.innerWidth - 8) izquierda = window.innerWidth - ancho - 8;
    if (izquierda < 8) izquierda = 8;
    menu.style.top = `${arriba}px`;
    menu.style.left = `${izquierda}px`;
    menuAbierto = menu;
    document.addEventListener("pointerdown", alPulsarFuera);
    document.addEventListener("keydown", alEscapeMenu);
  }

  function elegirDestino(titulo, soloUsuarios) {
    const opciones = destinosDeCopia(listaDestinos(), { claveActual: clave, soloUsuarios });
    return new Promise((resolve) => {
      const fondo = el("div", { class: "destinos", role: "dialog", "aria-label": titulo });
      const cerrar = (valor) => {
        fondo.remove();
        resolve(valor);
      };
      const filas = opciones.length
        ? opciones.map((destino) =>
            el("button", {
              type: "button",
              class: "editor-destino",
              text: destino.nombre,
              onclick: () => cerrar(destino.clave),
            }),
          )
        : [el("p", { class: "vacio", text: soloUsuarios ? "No hay otro usuario." : "No hay otro chat." })];
      fondo.append(
        el("div", { class: "destinos-caja" }, [
          el("strong", { text: titulo }),
          ...filas,
          el("button", { type: "button", class: "editor-otro", text: "Cancelar", onclick: () => cerrar("") }),
        ]),
      );
      fondo.addEventListener("click", (event) => {
        if (event.target === fondo) cerrar("");
      });
      document.body.append(fondo);
    });
  }

  async function copiarMensaje(msg, destino, reenvio) {
    if (msg.imagen_path && esNotaDeVoz(msg.imagen_path)) {
      const blob = await bajarFoto(msg.imagen_path);
      const tipo = blob.type || "audio/webm";
      const ext = tipo.includes("mp4") ? "mp4" : "webm";
      await enviarAudio(empleado.id, destino, new File([blob], `voz.${ext}`, { type: tipo }));
    } else if (msg.imagen_path) {
      const blob = await bajarFoto(msg.imagen_path);
      await publicarFoto(new File([blob], "foto.jpg", { type: blob.type || "image/jpeg" }), destino, msg.mensaje || "", false);
    } else {
      await enviarTexto(empleado.id, destino, msg.mensaje || "");
    }
    const nombre = destino === "general" ? "el chat general" : gente.find((persona) => persona.id === destino)?.nombre || "el chat";
    nota.textContent = reenvio ? `Reenviado a ${nombre}.` : `Enviado a ${nombre}.`;
  }

  async function pedirCopia(msg) {
    try {
      if (!gente.length) gente = await tomarGente();
      const destino = await elegirDestino("Reenviar a", true);
      if (!destino || cancelado) return;
      await copiarMensaje(msg, destino, true);
    } catch (error) {
      nota.textContent = error.message;
    }
  }

  async function quitarMensaje(msg) {
    if (!window.confirm("¿Borrar este mensaje?")) return;
    try {
      await borrarMensaje(msg.id);
      mensajes = mensajes.filter((item) => item.id !== msg.id);
      if (editandoId === msg.id) editandoId = "";
      await pintar();
    } catch (error) {
      nota.textContent = error.message;
    }
  }

  async function guardarEdicion(msg) {
    const voz = esNotaDeVoz(msg.imagen_path);
    const fallo = errorAlEditar(borrador, { archivo: Boolean(msg.imagen_path), voz });
    if (fallo) {
      nota.textContent = fallo;
      return;
    }
    const previa = leerCita(msg.mensaje);
    const texto = mensajeParaGuardar(previa ? mensajeConCita(previa, borrador) : borrador, { voz });
    try {
      const respuesta = await editarMensaje(msg.id, texto);
      const nuevo = respuesta.mensaje || { ...msg, mensaje: texto };
      mensajes = mensajes.map((item) => (item.id === msg.id ? { ...item, ...nuevo } : item));
      editandoId = "";
      nota.textContent = "";
      await pintar();
    } catch (error) {
      nota.textContent = error.message;
    }
  }

  function agregar(msg) {
    if (!perteneceAlChat(msg, empleado.id, clave)) return;
    if (mensajes.some((item) => item.id === msg.id)) return;
    mensajes.push(msg);
    mensajes.sort((a, b) => Date.parse(a.creado_at) - Date.parse(b.creado_at));
    pintar().then(() => alFinalSiHaceFalta(msg.remitente_id === empleado.id));
    marcarLeido(empleado.id, clave);
  }

  async function cargarInicial() {
    gente = await tomarGente();
    if (cancelado) return;
    for (const persona of gente) nombres.set(persona.id, persona.nombre);
    if (clave !== "general") {
      const otro = gente.find((persona) => persona.id === clave && persona.activo);
      if (!otro) {
        location.hash = "#/chats";
        return;
      }
      titulo = otro.nombre;
      puestoOtro = otro.puesto || "Tienda";
    }
    pintarCabecera();
    const pagina = await mensajesDe(clave, empleado.id);
    if (cancelado) return;
    mensajes = pagina;
    hayMas = pagina.length === PAGINA;
    await pintar();
    if (clave === "general" && !tutorialVisto()) {
      marcarTutorialVisto();
      hilo.querySelector(".video-msg")?.scrollIntoView({ block: "start" });
    } else {
      alFinalSiHaceFalta(true);
    }
    await marcarLeido(empleado.id, clave);
  }

  async function cargarAnteriores() {
    const primero = mensajes[0];
    if (!primero) return;
    const altura = hilo.scrollHeight;
    const pagina = await mensajesDe(clave, empleado.id, primero.creado_at);
    const nuevos = pagina.filter((msg) => !mensajes.some((item) => item.id === msg.id));
    hayMas = pagina.length === PAGINA;
    mensajes = [...nuevos, ...mensajes];
    await pintar();
    hilo.scrollTop = hilo.scrollHeight - altura;
  }

  let leyendo = false;
  let ultimaFoto = "";

  let caret = { inicio: 0, fin: 0 };

  function guardarCaret() {
    caret = {
      inicio: texto.selectionStart ?? texto.value.length,
      fin: texto.selectionEnd ?? texto.value.length,
    };
  }

  function insertarEnMensaje(signo) {
    const enfocado = document.activeElement === texto;
    const inicio = enfocado ? texto.selectionStart ?? caret.inicio : caret.inicio;
    const fin = enfocado ? texto.selectionEnd ?? caret.fin : caret.fin;
    const siguiente = texto.value.slice(0, inicio) + signo + texto.value.slice(fin);
    if (siguiente.length > MENSAJE_MAX) return;
    texto.value = siguiente;
    const pos = inicio + signo.length;
    caret = { inicio: pos, fin: pos };
    texto.focus();
    texto.setSelectionRange(pos, pos);
  }

  texto.addEventListener("keyup", guardarCaret);
  texto.addEventListener("click", guardarCaret);
  texto.addEventListener("input", guardarCaret);

  function listaDestinos() {
    const lista = [{ clave: "general", nombre: "Chat general" }];
    for (const persona of gente) {
      if (!persona.activo || persona.id === empleado.id) continue;
      lista.push({ clave: persona.id, nombre: persona.nombre });
    }
    return lista;
  }

  async function publicarFoto(file, destino, caption, citar = false) {
    const textoFoto = citar && respondiendo && destino === clave ? mensajeConCita(respondiendo, caption) : caption;
    if (textoFoto.length > MENSAJE_MAX) throw new Error("El mensaje es demasiado largo.");
    const msg = await enviarFoto(empleado.id, destino, file, textoFoto);
    if (destino === clave) {
      nota.textContent = "";
      respondiendo = null;
      pintarCita();
      agregar(msg);
      return;
    }
    const nombre = destino === "general" ? "el chat general" : gente.find((persona) => persona.id === destino)?.nombre || "el chat";
    nota.textContent = `Enviado a ${nombre}.`;
  }

  function abrirEdicion(file) {
    const src = URL.createObjectURL(file);
    cerrarFoto();
    abrirEditorFoto({
      src,
      aqui: clave,
      nombreAqui: titulo,
      destinos: listaDestinos(),
      alCerrar() {
        URL.revokeObjectURL(src);
      },
      alEnviar: (salida, destino, caption) => publicarFoto(salida, destino, caption, true),
    });
  }

  async function archivoListo(input) {
    let file = input.files?.[0];
    for (let i = 0; file && file.size === 0 && i < 5; i += 1) {
      await new Promise((resolver) => window.setTimeout(resolver, 200));
      file = input.files?.[0];
    }
    return file;
  }

  async function enviarActual() {
    if (ocupado) return;
    const caption = texto.value.trim();
    if (!caption) {
      nota.textContent = "Escribe un mensaje o elige una foto.";
      return;
    }
    const cuerpo = respondiendo ? mensajeConCita(respondiendo, caption) : caption;
    if (cuerpo.length > MENSAJE_MAX) {
      nota.textContent = "El mensaje es demasiado largo.";
      return;
    }
    ocupado = true;
    enviar.disabled = true;
    nota.textContent = "";
    try {
      const msg = await enviarTexto(empleado.id, clave, cuerpo);
      texto.value = "";
      respondiendo = null;
      pintarCita();
      agregar(msg);
    } catch (error) {
      nota.textContent = error.message;
    } finally {
      ocupado = false;
      enviar.disabled = false;
      texto.focus();
    }
  }

  async function usarArchivo(input) {
    if (leyendo || ocupado) return;
    leyendo = true;
    try {
      await leerArchivo(input);
    } finally {
      leyendo = false;
    }
  }

  async function leerArchivo(input) {
    const file = await archivoListo(input);
    if (!file) return;
    const marcaArchivo = `${file.name}:${file.size}:${file.lastModified}`;
    if (marcaArchivo === ultimaFoto) return;
    ultimaFoto = marcaArchivo;
    nota.textContent = "Preparando foto…";
    try {
      const lista = await prepararFoto(file);
      if (!gente.length) gente = await tomarGente();
      nota.textContent = "";
      abrirEdicion(lista);
    } catch (error) {
      nota.textContent = error.message;
    } finally {
      input.value = "";
      ultimaFoto = "";
    }
  }

  const alVolver = () => {
    if (document.visibilityState === "visible" && camara.files?.[0]) usarArchivo(camara);
  };
  document.addEventListener("visibilitychange", alVolver);
  camara.addEventListener("change", () => usarArchivo(camara));
  archivo.addEventListener("change", () => usarArchivo(archivo));
  function ponerMas(abierto) {
    if (!abierto && vozBtn.classList.contains("grabando")) return;
    iconos.hidden = !abierto;
    masBtn.classList.toggle("abierto", abierto);
    masBtn.setAttribute("aria-expanded", abierto ? "true" : "false");
  }
  masBtn.addEventListener("click", () => {
    ponerMas(iconos.hidden);
    if (!iconos.hidden) panelEmojis.hidden = true;
  });
  emojiBtn.addEventListener("click", () => {
    if (vozBtn.classList.contains("grabando")) return;
    panelEmojis.hidden = !panelEmojis.hidden;
    if (!panelEmojis.hidden) ponerMas(false);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    enviarActual();
  });

  let grabacion = null;
  let enviandoVoz = false;

  async function enviarNota(file) {
    ocupado = true;
    enviar.disabled = true;
    nota.textContent = "Subiendo nota de voz…";
    try {
      const msg = await enviarAudio(empleado.id, clave, file);
      nota.textContent = "";
      agregar(msg);
    } catch (error) {
      nota.textContent = error.message;
    } finally {
      ocupado = false;
      enviar.disabled = false;
    }
  }

  async function pararYEnviar() {
    if (!grabacion || enviandoVoz) return;
    enviandoVoz = true;
    const actual = grabacion;
    grabacion = null;
    vozBtn.classList.remove("grabando");
    vozBtn.textContent = "Voz";
    try {
      const file = await actual.detener();
      if (!file || file.size < 800) {
        nota.textContent = "La nota de voz fue muy corta.";
        return;
      }
      await enviarNota(file);
    } finally {
      enviandoVoz = false;
    }
  }

  async function empezarVoz() {
    if (ocupado || grabacion) return;
    const actual = crearGrabacion({
      alTiempo(segundos) {
        if (grabacion !== actual) return;
        vozBtn.textContent = segundos > 0 ? `Parar ${segundos}s` : "Parar";
        if (segundos >= actual.tope()) pararYEnviar();
      },
    });
    grabacion = actual;
    try {
      await actual.empezar();
      if (grabacion !== actual) return;
      vozBtn.classList.add("grabando");
      vozBtn.textContent = "Parar";
      nota.textContent = "Grabando… toca Parar para enviar.";
    } catch (error) {
      if (grabacion === actual) grabacion = null;
      actual.cancelar();
      vozBtn.classList.remove("grabando");
      vozBtn.textContent = "Voz";
      nota.textContent = error.message || "No se pudo usar el micrófono.";
    }
  }

  vozBtn.addEventListener("click", () => {
    if (grabacion) pararYEnviar();
    else empezarVoz();
  });

  const dejar = escucharMensajes(
    agregar,
    (viejo) => {
      if (!viejo?.id) return;
      mensajes = mensajes.filter((item) => item.id !== viejo.id);
      pintar();
    },
    (nuevo) => {
      if (!nuevo?.id || !perteneceAlChat(nuevo, empleado.id, clave)) return;
      const existe = mensajes.some((item) => item.id === nuevo.id);
      if (!existe) return;
      mensajes = mensajes.map((item) => (item.id === nuevo.id ? { ...item, ...nuevo } : item));
      pintar();
    },
  );

  pintarCabecera();
  cargarInicial().catch((error) => {
    nota.textContent = error.message;
  });

  return {
    node: root,
    destroy() {
      cancelado = true;
      document.removeEventListener("visibilitychange", alVolver);
      grabacion?.cancelar();
      grabacion = null;
      cerrarEditor();
      cerrarFoto();
      cerrarMenu();
      marca.detener();
      dejarMarcaPresencia();
      dejar();
    },
  };
}

function icono(dibujo) {
  const nodo = el("span", { class: "icono", "aria-hidden": "true" });
  nodo.innerHTML = dibujo;
  return nodo;
}

const ICONO_MAS =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
const ICONO_CAMARA =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-2h6l2 2h3v11H4z"/><circle cx="12" cy="13" r="3.2"/></svg>';
const ICONO_FOTO =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="m7 16 3.2-3.2L13.5 16l2-2L18 16"/></svg>';
const ICONO_VOZ =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v3"/></svg>';
const ICONO_EMOJI =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M8.5 10.5h.01M15.5 10.5h.01M8.8 14.8c.8 1 2 1.6 3.2 1.6s2.4-.6 3.2-1.6"/></svg>';
const ICONO_ENVIAR =
  '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 11.5 21 3l-7.2 18-2.3-7.5L3 11.5z"/></svg>';
