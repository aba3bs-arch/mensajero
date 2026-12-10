const MAX_LADO = 1600;
const MAX_BYTES = 5 * 1024 * 1024;

/** La cámara del celular a veces no declara el tipo, o manda HEIC. */
export function esImagen(file) {
  if (!file) return false;
  const tipo = file.type || "";
  if (!tipo || tipo === "application/octet-stream") return true;
  return tipo.startsWith("image/");
}

export function opcionesFoto(captura) {
  return {
    type: "file",
    accept: "image/*",
    ...(captura ? { capture: "environment" } : {}),
  };
}

function archivoJpeg(blob) {
  return new File([blob], "foto.jpg", { type: "image/jpeg" });
}

async function jpegDeFuente(fuente) {
  const ancho = fuente.width || fuente.naturalWidth || 0;
  const alto = fuente.height || fuente.naturalHeight || 0;
  if (!ancho || !alto) throw new Error("No se pudo preparar la foto.");
  const escala = Math.min(1, MAX_LADO / Math.max(ancho, alto));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(ancho * escala));
  canvas.height = Math.max(1, Math.round(alto * escala));
  canvas.getContext("2d").drawImage(fuente, 0, 0, canvas.width, canvas.height);
  fuente.close?.();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
  if (!blob) throw new Error("No se pudo preparar la foto.");
  if (blob.size > MAX_BYTES) throw new Error("La foto debe pesar menos de 5 MB.");
  return archivoJpeg(blob);
}

function jpegDesdeImagen(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      jpegDeFuente(img).then(resolve, reject);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo preparar la foto."));
    };
    img.src = url;
  });
}

async function pareceJpeg(file) {
  const bytes = new Uint8Array(await file.slice(0, 3).arrayBuffer());
  return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

const TIPOS_DIRECTOS = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

export async function prepararFoto(file) {
  if (!file) throw new Error("No se eligió ninguna foto.");
  if (!esImagen(file)) throw new Error("Solo se pueden enviar fotos.");
  if (file.size > 12 * 1024 * 1024) throw new Error("La foto es demasiado grande.");

  try {
    return await jpegDeFuente(await createImageBitmap(file));
  } catch (error) {
    if (error instanceof Error && /5 MB|demasiado|Solo se pueden/.test(error.message)) throw error;
  }

  try {
    return await jpegDesdeImagen(file);
  } catch (error) {
    if (error instanceof Error && /5 MB|demasiado|Solo se pueden/.test(error.message)) throw error;
  }

  if ((TIPOS_DIRECTOS.includes(file.type) || (await pareceJpeg(file))) && file.size <= MAX_BYTES) {
    return file.type === "image/jpeg" ? file : archivoJpeg(file);
  }
  if (file.size > MAX_BYTES) throw new Error("La foto debe pesar menos de 5 MB.");
  throw new Error("No se pudo preparar la foto.");
}
