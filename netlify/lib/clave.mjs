import { timingSafeEqual } from "node:crypto";

export function pepper() {
  const dedicado = (process.env.PIN_PEPPER || "").trim();
  if (dedicado) return dedicado;
  return (process.env.SETUP_SECRET || "").trim();
}

export function secretoConfigurado() {
  return (process.env.SETUP_SECRET || "").trim().length >= 8 && pepper().length >= 8;
}

/** La contraseña de Supabase Auth no es el PIN solo: así se cumple el mínimo de 6. */
export function claveDePin(pin) {
  const secreto = pepper();
  if (secreto.length < 8) {
    return { error: "Falta SETUP_SECRET (mínimo 8 caracteres) en Netlify." };
  }
  return { clave: `${pin}.${secreto}` };
}

export function secretoOk(dado) {
  const esperado = (process.env.SETUP_SECRET || "").trim();
  if (esperado.length < 8 || typeof dado !== "string") return false;
  const a = Buffer.from(dado);
  const b = Buffer.from(esperado);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
