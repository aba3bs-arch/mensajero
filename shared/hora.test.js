import { describe, expect, it } from "vitest";
import { formatDia, formatHora, formatReloj, lineasDeFecha } from "./hora.js";

const ahora = new Date("2026-12-09T23:10:00.000Z");

describe("formatHora", () => {
  it("muestra la hora de Hermosillo cuando el mensaje es de hoy", () => {
    const iso = "2026-12-09T22:30:00.000Z";
    expect(formatHora(iso, ahora)).toBe("15:30");
    expect(formatReloj(iso)).toBe("15:30");
  });

  it("en la lista dice Ayer si el mensaje es del día anterior", () => {
    const iso = "2026-12-08T22:30:00.000Z";
    expect(formatHora(iso, ahora)).toBe("Ayer");
    expect(formatDia(iso, ahora)).toBe("Ayer");
  });

  it("usa el nombre del día durante la semana y la fecha después", () => {
    expect(formatDia("2026-12-07T18:00:00.000Z", ahora)).toBe("Lunes");
    expect(formatDia("2026-11-20T18:00:00.000Z", ahora)).toBe("20/11/2026");
  });

  it("pone un separador solo cuando cambia el día", () => {
    const lineas = lineasDeFecha(
      ["2026-12-08T22:30:00.000Z", "2026-12-09T16:00:00.000Z", "2026-12-09T22:30:00.000Z"],
      ahora,
    );
    expect(lineas.map((linea) => linea.nueva)).toEqual([true, true, false]);
    expect(lineas.map((linea) => linea.dia)).toEqual(["Ayer", "Hoy", "Hoy"]);
    expect(lineas.map((linea) => linea.reloj)).toEqual(["15:30", "09:00", "15:30"]);
  });

  it("cruza el cambio de año", () => {
    const anoNuevo = new Date("2027-01-01T18:00:00.000Z");
    expect(formatDia("2026-12-31T20:00:00.000Z", anoNuevo)).toBe("Ayer");
  });
});
