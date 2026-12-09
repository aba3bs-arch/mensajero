import { describe, expect, it } from "vitest";
import { PIN_LONGITUD, validarPin } from "./pin.js";

describe("validarPin", () => {
  it("acepta 4 dígitos", () => {
    expect(validarPin("1001")).toBeNull();
    expect(PIN_LONGITUD).toBe(4);
  });

  it("rechaza letras, vacíos y otra longitud", () => {
    expect(validarPin("12ab")).toMatch(/números/);
    expect(validarPin("123")).toMatch(/4 dígitos/);
    expect(validarPin("12345")).toMatch(/4 dígitos/);
    expect(validarPin("")).toMatch(/números/);
    expect(validarPin("  42")).toMatch(/4 dígitos/);
  });
});
