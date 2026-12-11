import { accionEmpleado, escucharSolicitudes } from "./api.js";
import { avisoDeSolicitud, pantallaVisible } from "../shared/avisos.js";
import { claveSolicitud, solicitudesSinVer } from "../shared/mensajes.js";
import { avisarSolicitud } from "./avisos.js";

const CLAVE = "3b-nips-vistos";

function leidos() {
  try {
    const lista = JSON.parse(localStorage.getItem(CLAVE) || "[]");
    return Array.isArray(lista) ? lista.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function guardar(lista) {
  const claves = (lista || []).map(claveSolicitud).filter(Boolean).slice(0, 40);
  try {
    localStorage.setItem(CLAVE, JSON.stringify(claves));
  } catch {
    /* El celular no guardó las solicitudes ya vistas. */
  }
}

export function vigilarSolicitudes(empleado) {
  if (!empleado?.admin) return () => {};
  let cancelado = false;
  let ocupado = false;
  let pendiente = false;

  async function revisar() {
    if (cancelado) return;
    if (ocupado) {
      pendiente = true;
      return;
    }
    ocupado = true;
    try {
      const pedido = await accionEmpleado({ accion: "solicitudes" });
      if (cancelado) return;
      const lista = pedido.solicitudes || [];
      const nuevas = solicitudesSinVer(leidos(), lista);
      if (nuevas.length) {
        const aviso = avisoDeSolicitud(nuevas[0].nombre);
        const visible = pantallaVisible({
          visibilityState: document.visibilityState,
          appEnFondo: Boolean(window.__appEnFondo),
        });
        avisarSolicitud({ titulo: aviso.titulo, cuerpo: aviso.cuerpo, visible });
        window.dispatchEvent(new Event("nip-solicitud"));
      }
      guardar(lista);
    } catch {
      /* Sin red la solicitud se revisa en el siguiente intento. */
    } finally {
      ocupado = false;
      if (pendiente && !cancelado) {
        pendiente = false;
        revisar();
      }
    }
  }

  const dejarCanal = escucharSolicitudes(() => revisar());
  const timer = window.setInterval(revisar, 8000);
  window.__revisarSolicitudes = () => revisar();
  revisar();
  return () => {
    cancelado = true;
    window.clearInterval(timer);
    window.__revisarSolicitudes = null;
    dejarCanal();
  };
}
