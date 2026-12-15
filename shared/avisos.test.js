import { describe, expect, it } from "vitest";
import {
  claveDelMensaje,
  debeMostrarTarjeta,
  debeOfrecerApk,
  debePedirAvisos,
  debeMantenerEscucha,
  debeAvisarConteo,
  debeSonar,
  pantallaVisible,
  avisoDeSolicitud,
  destinoAviso,
  mensajeEsParaMi,
  modoInstalacion,
  textoPermisoAvisos,
  esNavegadorIncrustado,
  esSafariDeSistema,
  pasosInstalacionIos,
  resumenAviso,
  textoConteo,
  tituloConBadge,
  totalNoLeidos,
} from "./avisos.js";

const YO = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

describe("conteo de mensajes", () => {
  it("suma los no leídos y arma el texto del icono", () => {
    const filas = [
      { chat_clave: "general", titulo: "Chat general", no_leidos: 2, ultimo_en: "2026-12-10T18:00:00Z", ultimo_mensaje: "Hola" },
      { chat_clave: YO, titulo: "Ana", no_leidos: 1, ultimo_en: "2026-12-10T19:00:00Z", ultimo_mensaje: "Foto" },
    ];
    expect(totalNoLeidos(filas)).toBe(3);
    expect(textoConteo(0)).toBe("Sin mensajes nuevos");
    expect(textoConteo(1)).toBe("1 mensaje nuevo");
    expect(textoConteo(3)).toBe("3 mensajes nuevos");
    expect(textoConteo(120)).toBe("99+ mensajes nuevos");
    expect(tituloConBadge(3)).toBe("(3) 3B Official");
    expect(tituloConBadge(0)).toBe("3B Official");
    const aviso = resumenAviso(filas);
    expect(aviso.titulo).toBe("3 mensajes nuevos");
    expect(aviso.cuerpo).toBe("Ana: Foto");
    expect(aviso.clave).toBe(YO);
  });
});

describe("instalación y avisos", () => {
  it("elige cómo instalar y cuándo pedir el permiso", () => {
    expect(modoInstalacion({ instalada: false, ios: false, hayPrompt: true })).toBe("prompt");
    expect(modoInstalacion({ instalada: false, ios: true, hayPrompt: false })).toBe("ios");
    expect(modoInstalacion({ instalada: false, ios: false, hayPrompt: false })).toBe("menu");
    expect(modoInstalacion({ instalada: true, ios: true, hayPrompt: false })).toBe("lista");
    expect(textoPermisoAvisos({ permiso: "granted", ios: false, instalada: false })).toMatch(/activados/);
    expect(textoPermisoAvisos({ permiso: "default", ios: true, instalada: false })).toMatch(/inicio/);
    expect(textoPermisoAvisos({ permiso: "default", ios: false, instalada: false })).toMatch(/Windows/);
    expect(debePedirAvisos({ permiso: "default", soportado: true })).toBe(true);
    expect(debePedirAvisos({ permiso: "granted", soportado: true })).toBe(false);
    expect(debePedirAvisos({ permiso: "default", soportado: false })).toBe(false);
    expect(debeOfrecerApk({ ios: false, enApp: false })).toBe(true);
    expect(debeOfrecerApk({ ios: true, enApp: false })).toBe(false);
    expect(debeOfrecerApk({ ios: false, enApp: true })).toBe(false);
    expect(debeMostrarTarjeta({ ios: false, enApp: false, instalada: true, permiso: "granted", soportado: true })).toBe(true);
    expect(debeMostrarTarjeta({ ios: true, enApp: false, instalada: false, permiso: "granted", soportado: true })).toBe(true);
    expect(debeMostrarTarjeta({ ios: true, enApp: false, instalada: true, permiso: "granted", soportado: true })).toBe(false);
    expect(debeMostrarTarjeta({ ios: false, enApp: true, instalada: true, permiso: "denied", soportado: true })).toBe(true);
    expect(debeSonar({ visible: true, hash: "#/chat/general", clave: "general" })).toBe(false);
    expect(debeSonar({ visible: false, hash: "#/chat/general", clave: "general" })).toBe(true);
    expect(debeSonar({ visible: true, hash: "#/chats", clave: "general" })).toBe(true);
    expect(debeAvisarConteo({ anterior: 0, actual: 1, listo: false })).toBe(false);
    expect(debeAvisarConteo({ anterior: 1, actual: 1, listo: true })).toBe(false);
    expect(debeAvisarConteo({ anterior: 1, actual: 2, listo: true })).toBe(true);
    expect(pantallaVisible({ visibilityState: "visible", appEnFondo: false })).toBe(true);
    expect(pantallaVisible({ visibilityState: "visible", appEnFondo: true })).toBe(false);
    expect(pantallaVisible({ visibilityState: "hidden", appEnFondo: false })).toBe(false);
    expect(debeMantenerEscucha({ enApp: true, conSesion: true })).toBe(true);
    expect(debeMantenerEscucha({ enApp: true, conSesion: false })).toBe(false);
    expect(debeMantenerEscucha({ enApp: false, conSesion: true })).toBe(false);
    const safari =
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1";
    const chrome =
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/136.0.7103.91 Mobile/15E148 Safari/604.1";
    const whatsapp = `${safari} WhatsApp/2.24.1`;
    expect(esSafariDeSistema(safari)).toBe(true);
    expect(esSafariDeSistema(chrome)).toBe(false);
    expect(esSafariDeSistema(whatsapp)).toBe(false);
    expect(esNavegadorIncrustado(whatsapp)).toBe(true);
    expect(pasosInstalacionIos({ safari: true })[0]).toBe("Toca Compartir, el cuadrado con la flecha.");
    expect(pasosInstalacionIos({ safari: true }).some((paso) => paso.includes("Abrir como app web"))).toBe(true);
    expect(pasosInstalacionIos({ safari: false })[0]).toBe("Ábrela en Safari.");
    expect(claveDelMensaje({ destinatario_id: null, remitente_id: "otro" }, YO)).toBe("general");
  });

  it("abre el chat del aviso y rechaza otra ruta", () => {
    expect(destinoAviso("general")).toBe("/#/chat/general");
    expect(destinoAviso(YO)).toBe(`/#/chat/${YO}`);
    expect(destinoAviso("admin")).toBe("/#/admin");
    expect(destinoAviso("https://otro.example")).toBe("/#/chats");
    expect(avisoDeSolicitud("Ana").titulo).toBe("Solicitud de NIP");
    expect(avisoDeSolicitud("Ana").cuerpo).toBe("Ana pidió su NIP.");
    expect(avisoDeSolicitud("Ana").destino).toBe("/#/admin");
  });

  it("un mensaje es mío si es general o va dirigido a mí", () => {
    expect(mensajeEsParaMi({ remitente_id: "otro", destinatario_id: null }, YO)).toBe(true);
    expect(mensajeEsParaMi({ remitente_id: "otro", destinatario_id: YO }, YO)).toBe(true);
    expect(mensajeEsParaMi({ remitente_id: YO, destinatario_id: null }, YO)).toBe(false);
    expect(mensajeEsParaMi({ remitente_id: "otro", destinatario_id: "ajeno" }, YO)).toBe(false);
  });
});
