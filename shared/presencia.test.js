import { describe, expect, it } from "vitest";
import { idsPresentes, textoPresencia } from "./presencia.js";

describe("presencia", () => {
  it("toma los ids que siguen conectados", () => {
    expect(idsPresentes(null)).toEqual([]);
    expect(idsPresentes({ a: [{ en: true }], b: [] })).toEqual(["a"]);
  });

  it("dice quién está en línea", () => {
    expect(textoPresencia({ general: false, enLinea: true, puesto: "Tienda" })).toBe("En línea");
    expect(textoPresencia({ general: false, enLinea: false, puesto: "Tienda" })).toBe("Tienda");
    expect(textoPresencia({ general: false, enLinea: false, puesto: "" })).toBe("Desconectado");
    expect(textoPresencia({ general: true, cuantos: 0 })).toBe("Todos en la tienda");
    expect(textoPresencia({ general: true, cuantos: 1 })).toBe("1 en línea");
    expect(textoPresencia({ general: true, cuantos: 4 })).toBe("4 en línea");
  });
});
