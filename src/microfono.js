const MENSAJE = "El micrófono está bloqueado. Actívalo en los ajustes del celular y vuelve a llamar.";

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
