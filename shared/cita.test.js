import { describe, expect, it } from "vitest";
import { leerCita, mensajeConCita } from "./cita.js";

describe("citas", () => {
  it("guarda el nombre y el texto citado, y los vuelve a leer", () => {
    const mensaje = mensajeConCita({ nombre: "Ana López", texto: "Ya voy" }, "Te espero");
    expect(leerCita(mensaje)).toEqual({
      nombre: "Ana López",
      texto: "Ya voy",
      respuesta: "Te espero",
    });
  });

  it("un mensaje normal no trae cita", () => {
    expect(leerCita("Hola *Ana*")).toBe(null);
  });
});