import { describe, expect, it } from "vitest";
import { formatHora } from "./hora.js";

describe("formatHora", () => {
  it("muestra la hora de Hermosillo cuando el mensaje es de hoy", () => {
    const iso = "2026-12-09T22:30:00.000Z";
    const ahora = new Date("2026-12-09T23:10:00.000Z");
    expect(formatHora(iso, ahora)).toBe("15:30");
  });

  it("incluye el día si el mensaje es de otra fecha", () => {
    const iso = "2026-12-08T22:30:00.000Z";
    const ahora = new Date("2026-12-09T23:10:00.000Z");
    expect(formatHora(iso, ahora)).toBe("8 dic 15:30");
  });
});
