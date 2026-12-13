import { describe, expect, it } from "vitest";
import { conTutoriales, textoDuracion } from "./tutoriales-chat.js";

describe("tutoriales del chat", () => {
  it("pone las lecciones narradas al inicio del día en el general", () => {
    const ahora = new Date("2026-12-13T18:00:00");
    const real = { id: "real", creado_at: "2026-12-13T20:00:00.000Z", mensaje: "Hola" };
    const lista = conTutoriales("general", [real], ahora);
    expect(lista.map((msg) => msg.id)).toEqual([
      "tutorial-nip",
      "tutorial-instalar",
      "tutorial-fotos",
      "tutorial-responder",
      "real",
    ]);
    expect(lista[0].tutorial).toBe(true);
    expect(lista[0].mensaje).toBe("Pide tu NIP y entra con el PIN.");
    expect(lista[0].video).toBe("/tutoriales/nip.mp4");
    expect(conTutoriales("general", lista, ahora)).toHaveLength(5);
  });

  it("no los mete en un chat privado", () => {
    const real = { id: "real", creado_at: "2026-12-13T20:00:00.000Z" };
    expect(conTutoriales("otro", [real])).toEqual([real]);
  });

  it("escribe la duración como en un video", () => {
    expect(textoDuracion(8)).toBe("0:08");
    expect(textoDuracion(65)).toBe("1:05");
    expect(textoDuracion(0)).toBe("0:00");
  });
});
