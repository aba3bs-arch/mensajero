const FASES = new Set(["idle", "llamando", "entrante", "activa"]);

export function reducirLlamada(fase, evento) {
  const actual = FASES.has(fase) ? fase : "idle";
  if (evento === "invitar" && actual === "idle") return "llamando";
  if (evento === "entrar" && actual === "idle") return "entrante";
  if (evento === "aceptar" && (actual === "llamando" || actual === "entrante")) return "activa";
  if (evento === "colgar" || evento === "rechazar" || evento === "tiempo") return "idle";
  return actual;
}

export function salaLlamadaValida(sala) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(sala || ""));
}

export function errorMicrofono(nombre) {
  if (nombre === "NotAllowedError" || nombre === "SecurityError") {
    return "El micrófono está bloqueado. Actívalo en los ajustes del celular y vuelve a llamar.";
  }
  if (nombre === "NotFoundError" || nombre === "NotReadableError") {
    return "No se encontró el micrófono del celular.";
  }
  return "No se pudo usar el micrófono.";
}

export function debeAvisarLlamada({ fase, visible, appEnFondo }) {
  return fase === "entrante" && (Boolean(appEnFondo) || visible === false);
}
