import { describe, expect, it } from "vitest";
import {
  errorAlEditar,
  mensajeParaGuardar,
  claveSolicitud,
  nombreSolicitud,
  opcionesDeMensaje,
  puedeBorrarMensaje,
  puedeEditarMensaje,
  solicitudesSinVer,
  ticketSolicitud,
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
    expect(opcionesDeMensaje(mio, YO, false)).toEqual(["Responder", "Editar", "Borrar", "Reenviar"]);
    expect(opcionesDeMensaje(ajeno, YO, false)).toEqual(["Responder", "Reenviar"]);
    expect(opcionesDeMensaje(ajeno, YO, true)).toEqual(["Responder", "Borrar", "Reenviar"]);
    expect(opcionesDeMensaje(ajeno, YO, false, { responder: false })).toEqual(["Reenviar"]);
  });

  it("acepta un nombre para pedir NIP y rechaza uno vacío", () => {
    expect(nombreSolicitud("  Ana   López ")).toBe("Ana López");
    expect(nombreSolicitud("A")).toBe("");
    expect(nombreSolicitud("")).toBe("");
  });

  it("reconoce el ticket del celular y las solicitudes que aún no se vieron", () => {
    const ticket = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    expect(ticketSolicitud(ticket)).toBe(true);
    expect(ticketSolicitud("1234")).toBe(false);
    const nueva = { nombre: "Ana López", creado_at: "2026-12-11T08:00:00.000Z" };
    const vieja = { nombre: "Ana López", creado_at: "2026-12-11T07:00:00.000Z" };
    expect(solicitudesSinVer([claveSolicitud(vieja)], [vieja, nueva])).toEqual([nueva]);
    expect(solicitudesSinVer([claveSolicitud(nueva)], [nueva])).toEqual([]);
  });

  it("deja la nota de voz si el texto queda vacío", () => {
    expect(mensajeParaGuardar("  ", { voz: true })).toBe("Nota de voz");
    expect(mensajeParaGuardar("  Corrijo ", { voz: false })).toBe("Corrijo");
    expect(errorAlEditar("   ", { archivo: false })).toBe("Escribe el mensaje.");
    expect(errorAlEditar("   ", { archivo: true, voz: true })).toBe("");
  });
});
