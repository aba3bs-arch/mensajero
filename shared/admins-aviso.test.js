import { describe, expect, it } from "vitest";
import { chatsVisibles, empleadoVisible, esAdminAviso, nombreEnGeneral, puedeResponderles, veAdminsDeAviso } from "./admins-aviso.js";

const TIENDA = { id: "tienda", nombre: "Ana" };
const ABB = { id: "abb", nombre: "ABB" };
const FJBB = { id: "fjbb", nombre: "fjbb" };

describe("administradores de avisos", () => {
  it("reconoce a ABB, FJBB y JLBB", () => {
    expect(esAdminAviso("ABB")).toBe(true);
    expect(esAdminAviso(" fj bb ")).toBe(true);
    expect(esAdminAviso("JLBB")).toBe(true);
    expect(esAdminAviso("Ana")).toBe(false);
  });

  it("la tienda no ve a esos admin y ellos sí ven a la tienda", () => {
    expect(empleadoVisible(TIENDA, ABB)).toBe(false);
    expect(empleadoVisible(TIENDA, FJBB)).toBe(false);
    expect(empleadoVisible(TIENDA, { id: "otra", nombre: "Luis" })).toBe(true);
    expect(empleadoVisible(ABB, TIENDA)).toBe(true);
    expect(empleadoVisible(ABB, FJBB)).toBe(true);
    expect(empleadoVisible(TIENDA, TIENDA)).toBe(true);
    const principal = { id: "jefe", nombre: "Beto", admin: true };
    expect(veAdminsDeAviso(principal)).toBe(true);
    expect(veAdminsDeAviso(TIENDA)).toBe(false);
    expect(empleadoVisible(principal, ABB)).toBe(true);
    expect(empleadoVisible(principal, FJBB)).toBe(true);
    expect(nombreEnGeneral({ yo: principal, remitenteId: ABB.id, nombreRemitente: "ABB" })).toBe("ABB");
    expect(puedeResponderles({ yo: principal, remitenteId: ABB.id, nombreRemitente: "ABB" })).toBe(true);
  });

  it("en el general la tienda ve Aviso y no puede responderles", () => {
    expect(nombreEnGeneral({ yo: TIENDA, remitenteId: ABB.id, nombreRemitente: "" })).toBe("Aviso");
    expect(nombreEnGeneral({ yo: TIENDA, remitenteId: ABB.id, nombreRemitente: "ABB" })).toBe("Aviso");
    expect(nombreEnGeneral({ yo: ABB, remitenteId: TIENDA.id, nombreRemitente: "Ana" })).toBe("Ana");
    expect(puedeResponderles({ yo: TIENDA, remitenteId: ABB.id, nombreRemitente: "" })).toBe(false);
    expect(puedeResponderles({ yo: TIENDA, remitenteId: "otra", nombreRemitente: "Luis" })).toBe(true);
    expect(puedeResponderles({ yo: ABB, remitenteId: TIENDA.id, nombreRemitente: "Ana" })).toBe(true);
    expect(puedeResponderles({ yo: TIENDA, remitenteId: TIENDA.id, nombreRemitente: "Ana" })).toBe(true);
  });

  it("saca a los admin de la lista de la tienda y los deja en la de ellos", () => {
    const filas = [
      { chat_clave: "general", titulo: "Chat general" },
      { chat_clave: "abb", titulo: "ABB" },
      { chat_clave: "ana", titulo: "Ana" },
    ];
    expect(chatsVisibles(filas, "Ana").map((fila) => fila.titulo)).toEqual(["Chat general", "Ana"]);
    expect(chatsVisibles(filas, "FJBB")).toEqual(filas);
    expect(chatsVisibles(filas, { nombre: "Beto", admin: true })).toEqual(filas);
  });
});
