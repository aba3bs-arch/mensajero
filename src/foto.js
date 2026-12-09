const MAX_LADO = 1600;
const MAX_BYTES = 5 * 1024 * 1024;

export async function prepararFoto(file) {
  if (!file) throw new Error("No se eligió ninguna foto.");
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Solo JPG, PNG o WEBP.");
  }
  if (file.size > 12 * 1024 * 1024) throw new Error("La foto es demasiado grande.");

  try {
    const bitmap = await createImageBitmap(file);
    const escala = Math.min(1, MAX_LADO / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * escala));
    canvas.height = Math.max(1, Math.round(bitmap.height * escala));
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (!blob) throw new Error("No se pudo preparar la foto.");
    if (blob.size > MAX_BYTES) throw new Error("La foto debe pesar menos de 5 MB.");
    return new File([blob], "foto.jpg", { type: "image/jpeg" });
  } catch (error) {
    if (error instanceof Error && /5 MB|demasiado|Solo JPG|preparar/.test(error.message)) throw error;
    if (file.size > MAX_BYTES) throw new Error("La foto debe pesar menos de 5 MB.");
    return file;
  }
}
