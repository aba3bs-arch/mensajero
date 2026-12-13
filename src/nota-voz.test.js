import { describe, expect, it } from "vitest";
import { alternarNota } from "./nota-voz.js";

function nota(enPausa = true) {
  return {
    paused: enPausa,
    pause() {
      this.paused = true;
    },
    play() {
      this.paused = false;
      return Promise.resolve();
    },
  };
}

describe("alternarNota", () => {
  it("reproduce la nota tocada y pausa la que ya sonaba", () => {
    const anterior = nota(false);
    const actual = nota(true);
    const raiz = { querySelectorAll: () => [anterior, actual] };
    alternarNota(actual, raiz);
    expect(anterior.paused).toBe(true);
    expect(actual.paused).toBe(false);
  });

  it("un segundo toque pausa la misma nota", () => {
    const actual = nota(false);
    alternarNota(actual, { querySelectorAll: () => [actual] });
    expect(actual.paused).toBe(true);
  });
});
