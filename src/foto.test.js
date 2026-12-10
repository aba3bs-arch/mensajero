import { describe, expect, it } from "vitest";
import { esImagen, opcionesFoto } from "./foto.js";

describe("fotos del celular", () => {
  it("acepta la cámara aunque no traiga tipo, y el HEIC del iPhone", () => {
    expect(esImagen({ type: "" })).toBe(true);
    expect(esImagen({ type: "image/heic" })).toBe(true);
    expect(esImagen({ type: "image/jpeg" })).toBe(true);
    expect(esImagen({ type: "application/pdf" })).toBe(false);
    expect(esImagen(null)).toBe(false);
  });

  it("la cámara abre el lente de atrás y la galería deja elegir", () => {
    expect(opcionesFoto(true)).toEqual({ type: "file", accept: "image/*", capture: "environment" });
    expect(opcionesFoto(false)).toEqual({ type: "file", accept: "image/*" });
  });
});
