import { leerMicrofonoRecordado, recordarMicrofono } from "./preferencias.js";

const MENSAJE = "El micrófono está bloqueado. Actívalo en los ajustes del celular y vuelve a llamar.";

export function leerEstadoMicrofono({ nativo, permiso, recordado } = {}) {
  if (nativo === true) return "activado";
  if (nativo === false) return "bloqueado";
  if (permiso === "granted") return "activado";
  if (permiso === "denied") return "bloqueado";
  if (recordado === true) return "activado";
  if (recordado === false) return "bloqueado";
  return "pendiente";
}

export function textoMicrofono(estado) {
  if (estado === "activado") return "Activado";
  if (estado === "bloqueado") return "Bloqueado";
  return "Sin revisar";
}

function permisoDenegado(error) {
  return String(error?.message || "").includes("bloqueado");
}

async function revisarPermisoNavegador() {
  if (typeof navigator === "undefined" || !navigator.permissions?.query) return;
  try {
    const estado = await navigator.permissions.query({ name: "microphone" });
    if (estado.state === "denied") throw new Error(MENSAJE);
  } catch (error) {
    if (permisoDenegado(error)) throw error;
  }
}

export async function estadoMicrofono() {
  let nativo;
  const puente = typeof window !== "undefined" ? window.App3B : null;
  if (typeof puente?.microfonoPermitido === "function") {
    try {
      nativo = Boolean(puente.microfonoPermitido());
    } catch {
      nativo = undefined;
    }
  }
  let permiso = "";
  if (nativo == null && typeof navigator !== "undefined" && navigator.permissions?.query) {
    try {
      permiso = (await navigator.permissions.query({ name: "microphone" })).state;
    } catch {
      permiso = "";
    }
  }
  return leerEstadoMicrofono({ nativo, permiso, recordado: leerMicrofonoRecordado() });
}

function pedirCaptura() {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return Promise.resolve();
  return navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
    for (const pista of stream.getTracks()) pista.stop();
    recordarMicrofono(true);
  });
}

export function activarMicrofono() {
  const puente = typeof window !== "undefined" ? window.App3B : null;
  if (puente?.prepararMicrofono) {
    return prepararMicrofono({ abrirAjustes: true }).then(() => {
      recordarMicrofono(true);
    });
  }
  return pedirCaptura().catch((error) => {
    if (error?.name === "NotAllowedError" || error?.name === "SecurityError") recordarMicrofono(false);
    throw error;
  });
}

export function prepararMicrofono({ abrirAjustes = true } = {}) {
  const puente = typeof window !== "undefined" ? window.App3B : null;
  if (!puente?.prepararMicrofono) return revisarPermisoNavegador();
  return new Promise((resolve, reject) => {
    const espera = window.setTimeout(() => {
      window.__microfonoListo = null;
      reject(new Error(MENSAJE));
    }, 60000);
    window.__microfonoListo = (ok) => {
      window.clearTimeout(espera);
      window.__microfonoListo = null;
      if (ok) resolve();
      else reject(new Error(MENSAJE));
    };
    try {
      puente.prepararMicrofono(Boolean(abrirAjustes));
    } catch (error) {
      window.clearTimeout(espera);
      window.__microfonoListo = null;
      reject(error);
    }
  });
}
