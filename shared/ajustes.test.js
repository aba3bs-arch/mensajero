import { describe, expect, it } from "vitest";
import { archivoSonido, esNotaDeVoz, sonidoValido } from "./ajustes.js";
import { debeAvisarLlamada, errorMicrofono, reducirLlamada, salaLlamadaValida } from "./llamada.js";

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

  it("explica el micrófono bloqueado y avisa la llamada si la app no se ve", () => {
    expect(errorMicrofono("NotAllowedError")).toMatch(/bloqueado/);
    expect(errorMicrofono("NotFoundError")).toMatch(/micrófono/);
    expect(errorMicrofono("AbortError")).toMatch(/No se pudo usar/);
    expect(debeAvisarLlamada({ fase: "entrante", visible: true, appEnFondo: false })).toBe(false);
    expect(debeAvisarLlamada({ fase: "entrante", visible: false, appEnFondo: false })).toBe(true);
    expect(debeAvisarLlamada({ fase: "entrante", visible: true, appEnFondo: true })).toBe(true);
    expect(debeAvisarLlamada({ fase: "llamando", visible: false, appEnFondo: true })).toBe(false);
  });
});
