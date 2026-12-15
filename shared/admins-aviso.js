const CLAVES = new Set(["ABB", "FJBB", "JLBB"]);

export function claveAdmin(nombre) {
  return String(nombre ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]/g, "")
    .toUpperCase();
}

export function esAdminAviso(nombre) {
  return CLAVES.has(claveAdmin(nombre));
}

export function veAdminsDeAviso(yo) {
  if (yo && typeof yo === "object") return Boolean(yo.admin) || esAdminAviso(yo.nombre);
  return esAdminAviso(yo);
}

export function empleadoVisible(yo, otro) {
  if (!otro) return false;
  if (yo?.id && otro.id === yo.id) return true;
  if (veAdminsDeAviso(yo)) return true;
  return !esAdminAviso(otro.nombre);
}

export function nombreEnGeneral({ yo, remitenteId, nombreRemitente }) {
  if (remitenteId && remitenteId === yo?.id) return yo?.nombre || "Tú";
  if (veAdminsDeAviso(yo)) return nombreRemitente || "Empleado";
  if (!nombreRemitente || esAdminAviso(nombreRemitente)) return "Aviso";
  return nombreRemitente;
}

export function chatsVisibles(filas, yo) {
  const lista = filas ?? [];
  if (veAdminsDeAviso(yo)) return lista;
  return lista.filter((fila) => fila?.chat_clave === "general" || !esAdminAviso(fila?.titulo));
}

export function puedeResponderles({ yo, remitenteId, nombreRemitente }) {
  if (!remitenteId || remitenteId === yo?.id) return true;
  if (veAdminsDeAviso(yo)) return true;
  if (!nombreRemitente || esAdminAviso(nombreRemitente)) return false;
  return true;
}
