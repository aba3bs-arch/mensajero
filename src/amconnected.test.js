import { describe, expect, it } from "vitest";
import { PALABRA_AMCONNECTED, textoVisible } from "./amconnected.js";

describe("amconnected", () => {
  it("forma la palabra letra por letra", () => {
    expect(PALABRA_AMCONNECTED).toBe("amconnected");
    expect(textoVisible(PALABRA_AMCONNECTED, 0)).toBe("");
    expect(textoVisible(PALABRA_AMCONNECTED, 1)).toBe("a");
    expect(textoVisible(PALABRA_AMCONNECTED, 2)).toBe("am");
    expect(textoVisible(PALABRA_AMCONNECTED, 6)).toBe("amconn");
    expect(textoVisible(PALABRA_AMCONNECTED, PALABRA_AMCONNECTED.length)).toBe("amconnected");
    expect(textoVisible(PALABRA_AMCONNECTED, 40)).toBe("amconnected");
  });
});
