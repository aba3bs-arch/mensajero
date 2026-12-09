export function responder(status, data) {
  return {
    statusCode: status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
    body: JSON.stringify(data),
  };
}

export function cuerpo(event) {
  if (!event?.body) return null;
  try {
    const raw = event.isBase64Encoded
      ? Buffer.from(event.body, "base64").toString("utf8")
      : event.body;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function ipDe(event) {
  const headers = event?.headers || {};
  return (
    headers["x-nf-client-connection-ip"] ||
    String(headers["x-forwarded-for"] || "").split(",")[0].trim() ||
    "local"
  );
}

export function textoError(error, fallback) {
  const msg = String(error?.message || error?.details || "");
  if (/PIN en uso/i.test(msg)) return "Ese PIN ya lo usa otro empleado.";
  if (/PIN invalido/i.test(msg)) return "El PIN debe tener 4 dígitos.";
  if (/Nombre invalido/i.test(msg)) return "Escribe el nombre.";
  if (/Puesto invalido/i.test(msg)) return "El puesto es demasiado largo.";
  if (/administrador/i.test(msg)) return "Debe quedar al menos un administrador activo.";
  if (/does not exist|schema cache|PGRST202|42P01/i.test(msg)) {
    return "Falta ejecutar la migración SQL en Supabase.";
  }
  return fallback;
}
