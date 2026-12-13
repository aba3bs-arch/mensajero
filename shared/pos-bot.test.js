import { describe, expect, it } from "vitest";
import { responderPos } from "./pos-bot.js";

describe("responderPos", () => {
  it("explica cómo cobrar y no lo confunde con el corte", () => {
    expect(responderPos("¿Cómo cobro una venta?").id).toBe("cobrar");
    expect(responderPos("cómo hago el corte de caja").id).toBe("corte");
  });

  it("distingue alta, baja, reingreso y cambio de tienda", () => {
    expect(responderPos("cómo dar de alta un empleado").id).toBe("alta");
    expect(responderPos("cómo dar de baja").id).toBe("baja");
    expect(responderPos("quiero reingresar a alguien que ya tuvo baja").id).toBe("reingreso");
    expect(responderPos("cambiar de tienda a un empleado").id).toBe("tienda");
  });

  it("contesta pin, cubre turno, cedis y negativo", () => {
    expect(responderPos("no puedo entrar con mi pin").id).toBe("acceso");
    expect(responderPos("cómo pido un cubre turno").id).toBe("cubre");
    expect(responderPos("qué es el pin temporal").id).toBe("cubre");
    expect(responderPos("cedis").id).toBe("cedis");
    expect(responderPos("cómo abono un negativo").id).toBe("negativos");
  });

  it("saluda y no inventa lo que no está en las guías", () => {
    expect(responderPos("hola").id).toBe("saludo");
    expect(responderPos("¿qué clima hace hoy?").id).toBe("sin-respuesta");
    expect(responderPos("   ").id).toBe("vacio");
  });

  it("un saludo con pregunta responde la pregunta", () => {
    expect(responderPos("hola, cómo cobro").id).toBe("cobrar");
  });

  it("usa el tutorial del POS cuando la pregunta es de ese tema", () => {
    expect(responderPos("cómo cobro un servicio de luz").id).toBe("cobro-servicios-tesoreria");
    expect(responderPos("cómo cancelo una venta en ruta").texto.startsWith("Según el tutorial")).toBe(true);
    expect(responderPos("fondo de préstamos").id).toBe("fondo-prestamos-tesoreria");
  });
});
