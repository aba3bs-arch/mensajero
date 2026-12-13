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

export function capturaVoz() {
  return {
    echoCancellation: { ideal: true },
    noiseSuppression: { ideal: true },
    autoGainControl: { ideal: false },
    channelCount: { ideal: 1 },
    sampleRate: { ideal: 48000 },
  };
}

export function mejorarSdp(sdp) {
  const texto = String(sdp || "");
  const opus = texto.match(/a=rtpmap:(\d+) opus\/48000/i);
  if (!opus) return texto;
  const pt = opus[1];
  const extra = ["stereo=0", "sprop-stereo=0", "useinbandfec=1", "usedtx=1", "maxaveragebitrate=32000"];
  const fmtp = new RegExp(`a=fmtp:${pt} ([^\\r\\n]*)`);
  const encontrado = texto.match(fmtp);
  if (!encontrado) {
    return texto.replace(`a=rtpmap:${pt} opus/48000/2`, `a=rtpmap:${pt} opus/48000/2\r\na=fmtp:${pt} ${extra.join(";")}`);
  }
  const ya = new Set(encontrado[1].split(";").map((parte) => parte.split("=")[0]));
  const agregar = extra.filter((parte) => !ya.has(parte.split("=")[0]));
  if (!agregar.length) return texto;
  return texto.replace(fmtp, `a=fmtp:${pt} ${encontrado[1]};${agregar.join(";")}`);
}

export function debeAvisarLlamada({ fase, visible, appEnFondo }) {
  return fase === "entrante" && (Boolean(appEnFondo) || visible === false);
}
