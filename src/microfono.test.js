import { describe, expect, it } from "vitest";
import { leerEstadoMicrofono, textoMicrofono } from "./microfono.js";

describe("micrófono", () => {
  it("dice si está activado, bloqueado o sin revisar", () => {
    expect(leerEstadoMicrofono({ nativo: true })).toBe("activado");
    expect(leerEstadoMicrofono({ nativo: false })).toBe("bloqueado");
    expect(leerEstadoMicrofono({ permiso: "granted" })).toBe("activado");
    expect(leerEstadoMicrofono({ permiso: "denied" })).toBe("bloqueado");
    expect(leerEstadoMicrofono({ permiso: "prompt", recordado: true })).toBe("activado");
    expect(leerEstadoMicrofono({ recordado: true })).toBe("activado");
    expect(leerEstadoMicrofono({ permiso: "prompt" })).toBe("pendiente");
    expect(leerEstadoMicrofono()).toBe("pendiente");
    expect(textoMicrofono("activado")).toBe("Activado");
    expect(textoMicrofono("bloqueado")).toBe("Bloqueado");
    expect(textoMicrofono("pendiente")).toBe("Sin revisar");
  });
});
