import { describe, expect, it } from "vitest";
import { handler as estado } from "./functions/estado.mjs";
import { handler as login } from "./functions/login.mjs";
import { handler as mensajes } from "./functions/mensajes.mjs";
import { handler as solicitar } from "./functions/solicitar-pin.mjs";

describe("funciones de Netlify sin Supabase", () => {
  it("el estado dice que falta configuración", async () => {
    const res = await estado({ httpMethod: "GET", headers: {} });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).configurado).toBe(false);
  });

  it("rechaza un PIN mal formado antes de hablar con Supabase", async () => {
    const res = await login({
      httpMethod: "POST",
      headers: {},
      body: JSON.stringify({ pin: "12" }),
    });
    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body).error).toMatch(/4 dígitos/);
  });

  it("no entra si el servidor no tiene claves", async () => {
    const res = await login({
      httpMethod: "POST",
      headers: {},
      body: JSON.stringify({ pin: "1234" }),
    });
    expect(res.statusCode).toBe(503);
  });

  it("pide el nombre completo antes de solicitar un NIP", async () => {
    const res = await solicitar({
      httpMethod: "POST",
      headers: {},
      body: JSON.stringify({ nombre: "A" }),
    });
    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body).error).toMatch(/nombre/);
  });

  it("exige el ticket del celular para poder entregarle el NIP", async () => {
    const res = await solicitar({
      httpMethod: "POST",
      headers: {},
      body: JSON.stringify({ nombre: "Ana López" }),
    });
    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body).error).toMatch(/celular/);
  });

  it("no borra un mensaje sin sesión", async () => {
    const res = await mensajes({
      httpMethod: "POST",
      headers: {},
      body: JSON.stringify({ accion: "borrar", id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" }),
    });
    expect(res.statusCode).toBe(401);
  });
});