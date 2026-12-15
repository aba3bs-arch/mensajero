import { cerrarSesion, escucharMensajes, limpiarExpirados, miFicha, resumen, supabase, supabaseConfigurado } from "./api.js";
import { chatsVisibles } from "../shared/admins-aviso.js";
import { claveDelMensaje, debeAvisarConteo, debeMantenerEscucha, debeSonar, mensajeEsParaMi, pantallaVisible, resumenAviso, tituloConBadge } from "../shared/avisos.js";
import { debeAvisarLlamada } from "../shared/llamada.js";
import { claveChatValida } from "../shared/chat.js";
import { avisarLlegada, ponerBadge } from "./avisos.js";
import { enApp, guardarInstalacion } from "./instalar.js";
import { aplicarTema, archivoDeLlamada } from "./preferencias.js";
import { prepararSonido, tocarAviso } from "./sonido.js";
import { crearLlamadas } from "./llamada.js";
import { pantallaAdmin } from "./screens/admin.js";
import { pantallaAjustes } from "./screens/ajustes.js";
import { pantallaAyudaPos } from "./screens/ayuda-pos.js";
import { pantallaChat } from "./screens/chat.js";
import { pantallaLista } from "./screens/lista.js";
import { panelLlamada } from "./screens/panel-llamada.js";
import { entrarConPin, pantallaPin } from "./screens/pin.js";
import { conectarPresencia, dejarPresencia } from "./presencia.js";
import { vigilarSolicitudes } from "./solicitudes.js";
import "./styles.css";

if (new URLSearchParams(location.search).get("fondo") === "1") window.__appEnFondo = true;
aplicarTema();

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  guardarInstalacion(event);
});
window.addEventListener("appinstalled", () => guardarInstalacion(null));

const app = document.querySelector("#app");
let empleado = null;
let vista = null;
let vigilando = false;
let dejarAvisos = () => {};
let dejarSolicitudes = () => {};
let llamadas = null;
let timbre = "";
const panel = panelLlamada({
  contestar: () => llamadas?.aceptar(),
  rechazar: () => llamadas?.rechazar(),
  colgar: () => llamadas?.colgar(),
  silenciar: () => llamadas?.alternarSilencio(),
  altavoz: () => llamadas?.alternarAltavoz(),
});
document.body.append(panel.node);

function ruta() {
  const hash = location.hash || "#/chats";
  if (hash.startsWith("#/chat/")) {
    return { nombre: "chat", clave: decodeURIComponent(hash.slice("#/chat/".length)) };
  }
  if (hash === "#/ayuda-pos") return { nombre: "ayuda-pos" };
  if (hash === "#/admin") return { nombre: "admin" };
  if (hash === "#/ajustes") return { nombre: "ajustes" };
  return { nombre: "chats" };
}

function pintar() {
  vista?.destroy();
  vista = null;
  app.className = "";
  document.body.className = "";

  if (!empleado) {
    document.body.classList.add("en-pin");
    app.classList.add("en-pin");
    vista = pantallaPin({ onEntra });
  } else {
    const actual = ruta();
    if (actual.nombre === "chat" && claveChatValida(actual.clave)) {
      document.body.classList.add("en-chat");
      app.classList.add("en-chat");
      vista = pantallaChat({ empleado, clave: actual.clave, onLlamar });
    } else if (actual.nombre === "ayuda-pos") {
      document.body.classList.add("en-chat");
      app.classList.add("en-chat");
      vista = pantallaAyudaPos();
    } else if (actual.nombre === "ajustes") {
      document.body.classList.add("en-app");
      app.classList.add("en-app");
      vista = pantallaAjustes({ empleado, onSalir });
    } else if (actual.nombre === "admin" && empleado.admin) {
      document.body.classList.add("en-app");
      app.classList.add("en-app");
      vista = pantallaAdmin({
        empleado,
        onSalir,
        onFicha(ficha) {
          empleado = ficha;
        },
      });
    } else {
      document.body.classList.add("en-app");
      app.classList.add("en-app");
      vista = pantallaLista({ empleado, onSalir });
      if (actual.nombre !== "chats") location.hash = "#/chats";
    }
  }

  app.replaceChildren(vista.node);
}

function asegurarLlamadas() {
  if (llamadas || !empleado || !supabase) return;
  llamadas = crearLlamadas({
    supabase,
    yo: empleado.id,
    nombre: empleado.nombre,
    admin: Boolean(empleado.admin),
    alCambiar(estado) {
      panel.mostrar(estado);
      const puente = window.App3B;
      try {
        puente?.enLlamada?.(estado.fase === "activa" || estado.fase === "llamando");
      } catch {
        /* Este celular no cambia el altavoz. */
      }
      const avisar = debeAvisarLlamada({
        fase: estado.fase,
        visible: document.visibilityState === "visible",
        appEnFondo: Boolean(window.__appEnFondo),
      });
      if (avisar && puente?.avisarLlamada) {
        try {
          puente.avisarLlamada(estado.nombre || "Empleado");
        } catch {
          /* Sigue el timbre de la app. */
        }
      } else if (estado.fase === "entrante" && estado.sala !== timbre) {
        timbre = estado.sala;
        tocarAviso(archivoDeLlamada() || "/sonidos/llamada-3b.wav");
      }
      if (!avisar && estado.fase !== "entrante") {
        try {
          puente?.quitarLlamada?.();
        } catch {
          /* Sin aviso de llamada. */
        }
      }
      if (estado.fase !== "entrante") timbre = "";
    },
  });
  window.__alRechazar = () => llamadas?.rechazar();
}

function onLlamar(destino) {
  asegurarLlamadas();
  llamadas?.invitar(destino);
}

function sincronizarEscucha() {
  const puente = window.App3B;
  if (!puente) return;
  if (debeMantenerEscucha({ enApp: enApp(), conSesion: Boolean(empleado) })) puente.escuchar?.();
  else puente.dejar?.();
}

async function onEntra(pin) {
  prepararSonido();
  empleado = await entrarConPin(pin);
  vigilar();
  vigilarAvisos();
  dejarSolicitudes();
  dejarSolicitudes = vigilarSolicitudes(empleado);
  asegurarLlamadas();
  conectarPresencia(supabase, empleado.id);
  sincronizarEscucha();
  if (location.hash !== "#/chats") location.hash = "#/chats";
  else pintar();
}

async function onSalir() {
  dejarAvisos();
  dejarSolicitudes();
  dejarSolicitudes = () => {};
  llamadas?.cerrar();
  llamadas = null;
  dejarPresencia();
  window.__alRechazar = null;
  panel.mostrar({ fase: "idle" });
  empleado = null;
  sincronizarEscucha();
  await cerrarSesion();
  if (location.hash !== "#/") location.hash = "#/";
  else pintar();
}

async function revisarActivo() {
  if (!empleado || !supabase) return;
  try {
    const ficha = await miFicha(empleado.id);
    if (!ficha?.activo) {
      await onSalir();
      return;
    }
    empleado = ficha;
  } catch {
    /* Sin red la sesión sigue hasta que responda Supabase. */
  }
}

function vigilar() {
  if (vigilando) return;
  vigilando = true;
  window.setInterval(revisarActivo, 60_000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") revisarActivo();
  });
}

function totalGuardado() {
  try {
    return Math.max(0, Math.floor(Number(localStorage.getItem("3b-aviso-total")) || 0));
  } catch {
    return 0;
  }
}

function guardarTotal(total) {
  try {
    localStorage.setItem("3b-aviso-total", String(Math.max(0, Math.floor(Number(total) || 0))));
  } catch {
    /* El celular no guardó el conteo. */
  }
}

function vigilarAvisos() {
  if (!empleado) return;
  dejarAvisos();
  const yo = empleado.id;
  let timer = 0;
  let ultimo = 0;
  let listo = false;
  let cancelado = false;
  let pendiente = null;

  async function actualizar(porMensaje) {
    if (cancelado || !empleado) return;
    try {
      const aviso = resumenAviso(chatsVisibles(await resumen(), empleado));
      if (cancelado) return;
      document.title = tituloConBadge(aviso.total);
      await ponerBadge(aviso.total);
      const visible = pantallaVisible({
        visibilityState: document.visibilityState,
        appEnFondo: Boolean(window.__appEnFondo),
      });
      const clave = (porMensaje && claveDelMensaje(pendiente, yo)) || aviso.clave;
      const anterior = Math.max(ultimo, totalGuardado());
      const puede = listo || Boolean(window.__appEnFondo);
      if (debeAvisarConteo({ anterior, actual: aviso.total, listo: puede }) && debeSonar({ visible, hash: location.hash, clave })) {
        await avisarLlegada({
          titulo: aviso.titulo,
          cuerpo: aviso.cuerpo,
          total: aviso.total,
          clave: aviso.clave,
          visible,
        });
      }
      ultimo = aviso.total;
      listo = true;
      guardarTotal(aviso.total);
    } catch {
      /* Sin red el número se queda como estaba. */
    }
  }

  window.__revisarAvisos = () => {
    actualizar(false);
    window.__revisarSolicitudes?.();
  };
  const pulso = window.setInterval(() => window.__revisarAvisos?.(), 8000);
  const dejarCanal = escucharMensajes(
    (msg) => {
      if (!mensajeEsParaMi(msg, yo)) return;
      pendiente = msg;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => actualizar(true), 300);
    },
    () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => actualizar(false), 300);
    },
  );
  const alVer = () => {
    if (document.visibilityState === "visible") actualizar(false);
  };
  const alRuta = () => actualizar(false);
  document.addEventListener("visibilitychange", alVer);
  window.addEventListener("hashchange", alRuta);
  actualizar(false);

  dejarAvisos = () => {
    if (cancelado) return;
    cancelado = true;
    window.clearTimeout(timer);
    window.clearInterval(pulso);
    window.__revisarAvisos = null;
    dejarCanal();
    document.removeEventListener("visibilitychange", alVer);
    window.removeEventListener("hashchange", alRuta);
    document.title = "3B Official";
    ponerBadge(0);
    dejarAvisos = () => {};
  };
}

async function arrancar() {
  if (supabaseConfigurado && supabase) {
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      try {
        empleado = await miFicha(data.session.user.id);
      } catch {
        empleado = null;
      }
      if (!empleado?.activo) {
        empleado = null;
        await cerrarSesion();
      } else {
        vigilar();
        vigilarAvisos();
        dejarSolicitudes = vigilarSolicitudes(empleado);
        asegurarLlamadas();
        conectarPresencia(supabase, empleado.id);
        sincronizarEscucha();
        limpiarExpirados();
      }
    }
  }
  window.addEventListener("hashchange", pintar);
  navigator.serviceWorker?.addEventListener("message", (event) => {
    const destino = event.data?.destino;
    if (event.data?.tipo !== "abrir" || typeof destino !== "string") return;
    const url = new URL(destino, location.origin);
    if (url.origin !== location.origin) return;
    if (url.hash) location.hash = url.hash;
  });
  sincronizarEscucha();
  pintar();
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }
}

arrancar();
