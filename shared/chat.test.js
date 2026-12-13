import { describe, expect, it } from "vitest";
import { claveChatValida, destinosDeCopia, expiraFotoIso, perteneceAlChat, vistaPrevia } from "./chat.js";

const YO = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const OTRO = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const AJENO = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

describe("perteneceAlChat", () => {
  it("el general solo incluye mensajes sin destinatario", () => {
    expect(perteneceAlChat({ destinatario_id: null, remitente_id: OTRO }, YO, "general")).toBe(true);
    expect(perteneceAlChat({ destinatario_id: OTRO, remitente_id: YO }, YO, "general")).toBe(false);
  });

  it("el privado solo incluye el par y deja fuera al resto", () => {
    expect(
      perteneceAlChat({ remitente_id: OTRO, destinatario_id: YO }, YO, OTRO),
    ).toBe(true);
    expect(
      perteneceAlChat({ remitente_id: YO, destinatario_id: OTRO }, YO, OTRO),
    ).toBe(true);
    expect(
      perteneceAlChat({ remitente_id: AJENO, destinatario_id: OTRO }, YO, OTRO),
    ).toBe(false);
  });

  it("rechaza una clave que no es general ni uuid", () => {
    expect(claveChatValida("general")).toBe(true);
    expect(claveChatValida(YO)).toBe(true);
    expect(claveChatValida("Andrés")).toBe(false);
    expect(perteneceAlChat({ destinatario_id: null }, YO, "Andrés")).toBe(false);
  });
});

describe("destinosDeCopia", () => {
  const lista = [
    { clave: "general", nombre: "Chat general" },
    { clave: OTRO, nombre: "Ana" },
    { clave: AJENO, nombre: "Luis" },
  ];

  it("reenviar incluye el general y deja fuera el chat abierto", () => {
    expect(destinosDeCopia(lista, { claveActual: OTRO, soloUsuarios: false }).map((item) => item.clave)).toEqual([
      "general",
      AJENO,
    ]);
  });

  it("enviar a otro usuario deja fuera el general y el chat abierto", () => {
    expect(destinosDeCopia(lista, { claveActual: "general", soloUsuarios: true }).map((item) => item.nombre)).toEqual([
      "Ana",
      "Luis",
    ]);
  });
});

describe("expiraFotoIso", () => {
  it("queda debajo de 24 horas para que Supabase acepte la foto", () => {
    const ahora = Date.parse("2026-12-10T20:00:00.000Z");
    const expira = Date.parse(expiraFotoIso(ahora));
    expect(expira - ahora).toBe(23 * 60 * 60 * 1000);
    expect(expira).toBeLessThan(ahora + 24 * 60 * 60 * 1000);
  });
});

describe("vistaPrevia", () => {
  it("usa un texto vacío como sin mensajes", () => {
    expect(vistaPrevia("")).toBe("Sin mensajes");
    expect(vistaPrevia("  Hola  ")).toBe("Hola");
    expect(vistaPrevia('*Hola* "caja"')).toBe("Hola caja");
    expect(vistaPrevia("Foto · Nota de voz")).toBe("Nota de voz");
  });
});
