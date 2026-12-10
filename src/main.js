import { cerrarSesion, limpiarExpirados, miFicha, supabase, supabaseConfigurado } from "./api.js";
import { claveChatValida } from "../shared/chat.js";
import { pantallaAdmin } from "./screens/admin.js";
import { pantallaChat } from "./screens/chat.js";
import { pantallaLista } from "./screens/lista.js";
import { entrarConPin, pantallaPin } from "./screens/pin.js";
import { montarInstalacion } from "./instalar.js";
import "./styles.css";

const app = document.querySelector("#app");
let empleado = null;
let vista = null;
let vigilando = false;

function ruta() {
  const hash = location.hash || "#/chats";
  if (hash.startsWith("#/chat/")) {
    return { nombre: "chat", clave: decodeURIComponent(hash.slice("#/chat/".length)) };
  }
  if (hash === "#/admin") return { nombre: "admin" };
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
      vista = pantallaChat({ empleado, clave: actual.clave });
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
  montarInstalacion(app);
}

async function onEntra(pin) {
  empleado = await entrarConPin(pin);
  vigilar();
  if (location.hash !== "#/chats") location.hash = "#/chats";
  else pintar();
}

async function onSalir() {
  empleado = null;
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
        limpiarExpirados();
      }
    }
  }
  window.addEventListener("hashchange", pintar);
  pintar();
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }
}

arrancar();
