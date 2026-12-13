import { describe, expect, it } from "vitest";
import { esSoloEmoji, partesFormato, textoPlano } from "./formato.js";

describe("partesFormato", () => {
  it("pone en negrita lo que va entre asteriscos y en amarillo lo que va entre comillas", () => {
    expect(partesFormato("mira *esto* y \"eso\"")).toEqual([
      { tipo: "texto", texto: "mira " },
      { tipo: "negrita", texto: "esto" },
      { tipo: "texto", texto: " y " },
      { tipo: "resalte", texto: "eso" },
    ]);
  });

  it("acepta cursiva, tachado y comillas curvas", () => {
    expect(partesFormato("_hola_ ~no~ “aviso”")).toEqual([
      { tipo: "cursiva", texto: "hola" },
      { tipo: "texto", texto: " " },
      { tipo: "tachado", texto: "no" },
      { tipo: "texto", texto: " " },
      { tipo: "resalte", texto: "aviso" },
    ]);
  });

  it("deja los emojis y las marcas sueltas como texto", () => {
    expect(partesFormato("listo ✅ * *")).toEqual([{ tipo: "texto", texto: "listo ✅ * *" }]);
    expect(textoPlano('*Hola* "caja"')).toBe("Hola caja");
  });

  it("no cruza un salto de línea", () => {
    expect(partesFormato("*hola\nque*")).toEqual([{ tipo: "texto", texto: "*hola\nque*" }]);
  });

  it("reconoce un mensaje que es solo emojis para pegarlos grandes", () => {
    expect(esSoloEmoji("😀")).toBe(true);
    expect(esSoloEmoji("❤️")).toBe(true);
    expect(esSoloEmoji("👍🏻😂")).toBe(true);
    expect(esSoloEmoji("👨‍👩‍👧")).toBe(true);
    expect(esSoloEmoji("😀😀😀😀")).toBe(false);
    expect(esSoloEmoji("hola 😀")).toBe(false);
    expect(esSoloEmoji("   ")).toBe(false);
  });
});
