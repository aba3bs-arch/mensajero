export function idsPresentes(estado) {
  if (!estado || typeof estado !== "object") return [];
  return Object.keys(estado).filter((id) => Array.isArray(estado[id]) && estado[id].length > 0);
}

export function textoPresencia({ general, enLinea, cuantos, puesto }) {
  if (general) {
    const n = Math.max(0, Math.floor(Number(cuantos) || 0));
    if (n <= 0) return "Todos en la tienda";
    if (n === 1) return "1 en línea";
    return `${n} en línea`;
  }
  if (enLinea) return "En línea";
  return puesto || "Desconectado";
}
