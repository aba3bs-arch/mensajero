import { archivoSonido, SONIDO_DEFECTO, sonidoValido } from "../shared/ajustes.js";

const SONIDO = "mensajero-sonido";
const VIBRAR = "mensajero-vibrar";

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
