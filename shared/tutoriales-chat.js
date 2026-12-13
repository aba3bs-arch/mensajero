export const TUTORIALES = [
  {
    id: "tutorial-enviar",
    video: "/tutoriales/enviar.mp4",
    poster: "/tutoriales/enviar.jpg",
    mensaje: "Escribe y toca enviar.",
  },
  {
    id: "tutorial-responder",
    video: "/tutoriales/responder.mp4",
    poster: "/tutoriales/responder.jpg",
    mensaje: "Desliza el mensaje para responder.",
  },
  {
    id: "tutorial-mas",
    video: "/tutoriales/mas.mp4",
    poster: "/tutoriales/mas.jpg",
    mensaje: "Toca + para cámara, foto o nota de voz.",
  },
];

export function textoDuracion(segundos) {
  const total = Math.max(0, Math.floor(Number(segundos) || 0));
  const minutos = Math.floor(total / 60);
  const resto = total % 60;
  return `${minutos}:${String(resto).padStart(2, "0")}`;
}

export function conTutoriales(clave, mensajes, ahora = new Date()) {
  const lista = mensajes ?? [];
  if (clave !== "general") return lista;
  const inicio = new Date(ahora);
  inicio.setHours(0, 1, 0, 0);
  const extras = TUTORIALES.map((item, indice) => ({
    id: item.id,
    tutorial: true,
    remitente_id: "3b",
    destinatario_id: null,
    mensaje: item.mensaje,
    video: item.video,
    poster: item.poster,
    creado_at: new Date(inicio.getTime() + indice * 1000).toISOString(),
  }));
  const ids = new Set(lista.map((msg) => msg.id));
  return [...extras.filter((msg) => !ids.has(msg.id)), ...lista].sort(
    (a, b) => Date.parse(a.creado_at) - Date.parse(b.creado_at),
  );
}
