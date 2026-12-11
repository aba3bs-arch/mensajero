import { describe, expect, it } from "vitest";
import {
  errorAlEditar,
  mensajeParaGuardar,
  nombreSolicitud,
  puedeBorrarMensaje,
  puedeEditarMensaje,
} from "./mensajes.js";

const YO = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const OTRO = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

describe("mensajes propios", () => {
  const mio = { id: "1", remitente_id: YO, mensaje: "Hola" };
  const ajeno = { id: "2", remitente_id: OTRO, mensaje: "Hola" };

  it("el autor edita y borra el suyo, y el admin borra cualquiera", () => {
    expect(puedeEditarMensaje(mio, YO)).toBe(true);
    expect(puedeEditarMensaje(ajeno, YO)).toBe(false);
    expect(puedeBorrarMensaje(mio, YO, false)).toBe(true);
    expect(puedeBorrarMensaje(ajeno, YO, false)).toBe(false);
    expect(puedeBorrarMensaje(ajeno, YO, true)).toBe(true);
  });

  it("acepta un nombre para pedir NIP y rechaza uno vacío", () => {
    expect(nombreSolicitud("  Ana   López ")).toBe("Ana López");
    expect(nombreSolicitud("A")).toBe("");
    expect(nombreSolicitud("")).toBe("");
  });

  it("deja la nota de voz si el texto queda vacío", () => {
    expect(mensajeParaGuardar("  ", { voz: true })).toBe("Nota de voz");
    expect(mensajeParaGuardar("  Corrijo ", { voz: false })).toBe("Corrijo");
    expect(errorAlEditar("   ", { archivo: false })).toBe("Escribe el mensaje.");
    expect(errorAlEditar("   ", { archivo: true, voz: true })).toBe("");
  });
});
