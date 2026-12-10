export const PIN_LONGITUD = 4;

export function validarPin(pin) {
  const valor = String(pin ?? "").trim();
  if (!/^\d+$/.test(valor)) return "El PIN solo debe tener números.";
  if (valor.length !== PIN_LONGITUD) {
    return `El PIN debe tener ${PIN_LONGITUD} dígitos.`;
  }
  return null;
}

export function sugerirPin() {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 10000;
  return String(n).padStart(PIN_LONGITUD, "0");
}
