import { describe, expect, it } from "vitest";
import { planInstalacion } from "./instalar.js";

describe("planInstalacion", () => {
  it("no ofrece instalar si ya está en la pantalla de inicio", () => {
    expect(planInstalacion({ instalada: true, ios: true, android: false, prompt: true })).toBeNull();
  });

  it("en Android usa el aviso del navegador cuando Chrome lo da", () => {
    expect(planInstalacion({ instalada: false, ios: false, android: true, prompt: true })).toBe("prompt");
  });

  it("en iPhone explica Compartir", () => {
    expect(planInstalacion({ instalada: false, ios: true, android: false, prompt: false })).toBe("ios");
  });

  it("en Android sin aviso explica el menú de Chrome", () => {
    expect(planInstalacion({ instalada: false, ios: false, android: true, prompt: false })).toBe("android");
  });

  it("en una computadora espera a que el navegador ofrezca instalar", () => {
    expect(planInstalacion({ instalada: false, ios: false, android: false, prompt: false })).toBeNull();
  });
});
