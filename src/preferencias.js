import {
  archivoLlamada,
  archivoSonido,
  LLAMADA_DEFECTO,
  SONIDO_DEFECTO,
  TEMA_DEFECTO,
  sonidoValido,
  temaValido,
  tonoLlamadaValido,
} from "../shared/ajustes.js";

const SONIDO = "mensajero-sonido";
const LLAMADA = "mensajero-llamada";
const TEMA = "mensajero-tema";
const VIBRAR = "mensajero-vibrar";
const MICROFONO = "mensajero-microfono";

export function leerSonido() {
  try {
    return sonidoValido(localStorage.getItem(SONIDO));
  } catch {
    return SONIDO_DEFECTO;
  }
}

export function guardarSonido(id) {
  const valor = sonidoValido(id);
  try {
    localStorage.setItem(SONIDO, valor);
  } catch {
    /* El celular no dejó guardar la preferencia. */
  }
  return valor;
}

export function archivoElegido() {
  return archivoSonido(leerSonido());
}

export function leerLlamada() {
  try {
    return tonoLlamadaValido(localStorage.getItem(LLAMADA));
  } catch {
    return LLAMADA_DEFECTO;
  }
}

export function guardarLlamada(id) {
  const valor = tonoLlamadaValido(id);
  try {
    localStorage.setItem(LLAMADA, valor);
  } catch {
    /* El celular no dejó guardar la preferencia. */
  }
  return valor;
}

export function archivoDeLlamada() {
  return archivoLlamada(leerLlamada(), leerSonido());
}

export function leerTema() {
  try {
    return temaValido(localStorage.getItem(TEMA));
  } catch {
    return TEMA_DEFECTO;
  }
}

export function guardarTema(id) {
  const valor = temaValido(id);
  try {
    localStorage.setItem(TEMA, valor);
  } catch {
    /* El celular no dejó guardar la preferencia. */
  }
  aplicarTema(valor);
  return valor;
}

export function aplicarTema(id = leerTema()) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.tema = temaValido(id);
}

export function leerMicrofonoRecordado() {
  try {
    const valor = localStorage.getItem(MICROFONO);
    if (valor === "1") return true;
    if (valor === "0") return false;
  } catch {
    /* Sin almacenamiento. */
  }
  return undefined;
}

export function recordarMicrofono(activo) {
  try {
    localStorage.setItem(MICROFONO, activo ? "1" : "0");
  } catch {
    /* El celular no dejó guardar la preferencia. */
  }
}

export function leerVibrar() {
  try {
    return localStorage.getItem(VIBRAR) !== "0";
  } catch {
    return true;
  }
}

export function guardarVibrar(activo) {
  try {
    localStorage.setItem(VIBRAR, activo ? "1" : "0");
  } catch {
    /* El celular no dejó guardar la preferencia. */
  }
}
