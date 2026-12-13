/** Una respuesta cita el mensaje con marcas que no chocan con la negrita ni el resalte. */
export function mensajeConCita({ nombre, texto }, respuesta) {
  const quien = String(nombre || "Mensaje")
    .replace(/[«»:|\n]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40) || "Mensaje";
  const cita = String(texto || "")
    .replace(/[«»]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140);
  const cuerpo = String(respuesta || "").replace(/^\n+/, "");
  return `««${quien}|${cita}»»\n${cuerpo}`;
}

export function leerCita(mensaje) {
  const coincidencia = String(mensaje || "").match(/^««([^|»]+)\|([^»]*)»»\n([\s\S]*)$/);
  if (!coincidencia) return null;
  return {
    nombre: coincidencia[1].trim(),
    texto: coincidencia[2].trim(),
    respuesta: coincidencia[3],
  };
}
