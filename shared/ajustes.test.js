import { describe, expect, it } from "vitest";
import { archivoSonido, esNotaDeVoz, sonidoValido } from "./ajustes.js";
import { reducirLlamada, salaLlamadaValida } from "./llamada.js";

describe("sonidos", () => {
  it("acepta los sonidos conocidos y deja Tienda si no reconoce el valor", () => {
    expect(sonidoValido("suave")).toBe("suave");
    expect(sonidoValido("ninguno")).toBe("ninguno");
    expect(sonidoValido("otro")).toBe("tienda");
    expect(archivoSonido("alerta")).toBe("/sonidos/alerta.wav");
    expect(archivoSonido("ninguno")).toBe("");
  });

  it("reconoce una nota de voz y no una foto", () => {
    expect(esNotaDeVoz("abc/voz.webm")).toBe(true);
    expect(esNotaDeVoz("abc/foto.jpg")).toBe(false);
  });
});

describe("llamada", () => {
  it("pasa de idle a activa y vuelve a idle al colgar", () => {
    expect(reducirLlamada("idle", "invitar")).toBe("llamando");
    expect(reducirLlamada("llamando", "aceptar")).toBe("activa");
    expect(reducirLlamada("idle", "entrar")).toBe("entrante");
    expect(reducirLlamada("entrante", "rechazar")).toBe("idle");
    expect(reducirLlamada("activa", "colgar")).toBe("idle");
    expect(reducirLlamada("activa", "invitar")).toBe("activa");
  });

  it("solo acepta una sala con forma de uuid", () => {
    expect(salaLlamadaValida("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa")).toBe(true);
    expect(salaLlamadaValida("sala")).toBe(false);
  });
});
