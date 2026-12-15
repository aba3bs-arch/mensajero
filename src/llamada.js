import { esAdminAviso } from "../shared/admins-aviso.js";
import { capturaVoz, errorMicrofono, mejorarSdp, reducirLlamada, salaLlamadaValida } from "../shared/llamada.js";
import { prepararMicrofono } from "./microfono.js";

const STUN = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };

function abrirCanal(supabase, nombre) {
  return supabase.channel(nombre, { config: { broadcast: { self: false } } });
}

function esperarCanal(canal) {
  return new Promise((resolve, reject) => {
    const espera = window.setTimeout(() => reject(new Error("tiempo")), 8000);
    canal.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        window.clearTimeout(espera);
        resolve(canal);
      }
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        window.clearTimeout(espera);
        reject(new Error("No se pudo abrir la llamada."));
      }
    });
  });
}

export function crearLlamadas({ supabase, yo, nombre, admin = false, alCambiar }) {
  let fase = "idle";
  let otro = null;
  let salaId = "";
  let sala = null;
  let pc = null;
  let local = null;
  let pendientes = [];
  let timer = 0;
  let reintento = 0;
  let silenciado = false;
  let altavoz = false;
  let respondiendo = false;

  function publicar(texto = "", flujo = null) {
    alCambiar?.({
      fase,
      nombre: otro?.nombre || "",
      de: otro?.id || "",
      sala: salaId,
      silenciado,
      altavoz,
      texto,
      flujo,
    });
  }

  function poner(evento, texto = "") {
    fase = reducirLlamada(fase, evento);
    if (fase === "idle") window.clearTimeout(timer);
    publicar(texto);
  }

  const entrada = abrirCanal(supabase, `llamadas:${yo}`);
  entrada.on("broadcast", { event: "señal" }, ({ payload }) => recibirPersonal(payload));
  esperarCanal(entrada).catch(() => {});

  function recibirPersonal(payload) {
    if (!payload || payload.de === yo) return;
    if (!salaLlamadaValida(payload.sala)) return;
    if (payload.tipo === "invitar") {
      if (!admin && !esAdminAviso(nombre) && esAdminAviso(payload.nombre)) return;
      if (fase === "entrante" && payload.sala === salaId && payload.de === otro?.id) return;
      if (fase !== "idle") return;
      otro = { id: payload.de, nombre: String(payload.nombre || "Empleado").slice(0, 80) };
      salaId = payload.sala;
      poner("entrar");
      prepararMicrofono({ abrirAjustes: false }).catch(() => {});
      timer = window.setTimeout(() => rechazar(), 90000);
      if (window.__contestarPendiente) {
        window.__contestarPendiente = false;
        aceptar();
      }
      return;
    }
    if (payload.tipo === "acepto" && fase === "llamando" && payload.sala === salaId && payload.de === otro?.id) {
      window.clearTimeout(timer);
      conectar(true);
      return;
    }
    if (payload.tipo === "rechazo" && fase === "llamando" && payload.de === otro?.id) {
      terminar("No contestó");
    }
  }

  async function enviarA(id, payload) {
    const envio = abrirCanal(supabase, `llamadas:${id}`);
    await esperarCanal(envio);
    await envio.send({ type: "broadcast", event: "señal", payload });
    if (envio !== entrada) window.setTimeout(() => supabase.removeChannel(envio), 1200);
  }

  function avisarAudio(activo) {
    const puente = window.App3B;
    try {
      puente?.enLlamada?.(activo);
      if (activo) puente?.altavoz?.(altavoz);
    } catch {
      /* El navegador no cambia el auricular. */
    }
  }

  async function abrirMic(abrirAjustes = true) {
    if (local) return;
    altavoz = false;
    avisarAudio(true);
    await prepararMicrofono({ abrirAjustes });
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("Este celular no puede hacer llamadas.");
    try {
      local = await navigator.mediaDevices.getUserMedia({ audio: capturaVoz(), video: false });
    } catch (error) {
      if (error?.name !== "OverconstrainedError" && error?.name !== "ConstraintNotSatisfiedError") {
        throw new Error(errorMicrofono(error?.name));
      }
      try {
        local = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      } catch (segundo) {
        throw new Error(errorMicrofono(segundo?.name));
      }
    }
    local.getAudioTracks().forEach((track) => {
      track.contentHint = "speech";
    });
  }

  function programarReintento() {
    window.clearInterval(reintento);
    reintento = window.setInterval(() => {
      if (fase !== "llamando" || !otro) return;
      enviarA(otro.id, { tipo: "invitar", de: yo, nombre, sala: salaId }).catch(() => {});
    }, 3000);
  }

  async function invitar(destino) {
    if (fase !== "idle" || !destino?.id || destino.id === yo) return;
    if (!admin && !esAdminAviso(nombre) && esAdminAviso(destino.nombre)) return;
    otro = { id: destino.id, nombre: destino.nombre || "Empleado" };
    salaId = crypto.randomUUID();
    poner("invitar");
    publicar("Conectando el micrófono…");
    try {
      await abrirMic(true);
    } catch (error) {
      if (fase === "llamando") terminar(error.message || "El micrófono está bloqueado.");
      return;
    }
    if (fase !== "llamando") {
      local?.getTracks().forEach((track) => track.stop());
      local = null;
      return;
    }
    publicar("");
    try {
      await enviarA(destino.id, {
        tipo: "invitar",
        de: yo,
        nombre,
        sala: salaId,
      });
      timer = window.setTimeout(() => terminar("No contestó"), 90000);
      programarReintento();
    } catch {
      terminar("No se pudo llamar.");
    }
  }

  async function aceptar() {
    if (respondiendo || fase !== "entrante" || !otro) return;
    respondiendo = true;
    window.clearTimeout(timer);
    publicar("Conectando el micrófono…");
    try {
      await abrirMic(true);
      if (fase !== "entrante" || !otro) {
        local?.getTracks().forEach((track) => track.stop());
        local = null;
        return;
      }
      await unirSala();
      await prepararPeer(false);
      await enviarA(otro.id, { tipo: "acepto", de: yo, nombre, sala: salaId });
      if (fase !== "entrante") return;
      poner("aceptar");
    } catch (error) {
      if (fase === "entrante") terminar(error.message || "No se pudo contestar.");
    } finally {
      respondiendo = false;
    }
  }

  function rechazar() {
    if (fase === "entrante" && otro) {
      enviarA(otro.id, { tipo: "rechazo", de: yo, sala: salaId }).catch(() => {});
    }
    terminar(fase === "llamando" ? "No contestó" : "");
  }

  async function unirSala() {
    if (sala) return;
    sala = abrirCanal(supabase, `sala:${salaId}`);
    sala.on("broadcast", { event: "señal" }, ({ payload }) => {
      recibirSala(payload).catch(() => terminar("Se cortó la llamada."));
    });
    await esperarCanal(sala);
  }

  async function conectar(ofrezco) {
    try {
      await abrirMic();
      await unirSala();
      await prepararPeer(ofrezco);
      poner("aceptar");
    } catch {
      terminar("No se pudo conectar la llamada.");
    }
  }

  async function prepararPeer(ofrezco) {
    if (pc) return;
    pc = new RTCPeerConnection(STUN);
    local.getTracks().forEach((track) => pc.addTrack(track, local));
    await limitarRuido(pc);
    pc.onicecandidate = (event) => {
      if (event.candidate) enviarSala({ tipo: "hielo", de: yo, candidate: event.candidate.toJSON() });
    };
    pc.ontrack = (event) => {
      publicar("", event.streams[0]);
    };
    if (ofrezco) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription({ type: "offer", sdp: mejorarSdp(offer.sdp) });
      await enviarSala({ tipo: "oferta", de: yo, sdp: pc.localDescription.sdp });
    }
  }

  async function recibirSala(payload) {
    if (!payload || payload.de === yo || !pc) return;
    if (payload.tipo === "oferta") {
      await pc.setRemoteDescription({ type: "offer", sdp: payload.sdp });
      await vaciarHielo();
      const answer = await pc.createAnswer();
      await pc.setLocalDescription({ type: "answer", sdp: mejorarSdp(answer.sdp) });
      await enviarSala({ tipo: "respuesta", de: yo, sdp: pc.localDescription.sdp });
    } else if (payload.tipo === "respuesta") {
      await pc.setRemoteDescription({ type: "answer", sdp: payload.sdp });
      await vaciarHielo();
    } else if (payload.tipo === "hielo" && payload.candidate) {
      if (!pc.remoteDescription) pendientes.push(payload.candidate);
      else await pc.addIceCandidate(payload.candidate);
    } else if (payload.tipo === "colgar") {
      terminar("Llamada terminada");
    }
  }

  async function vaciarHielo() {
    const lista = pendientes;
    pendientes = [];
    for (const candidate of lista) await pc.addIceCandidate(candidate);
  }

  function enviarSala(payload) {
    return sala?.send({ type: "broadcast", event: "señal", payload });
  }

  async function limitarRuido(conexion) {
    const envio = conexion.getSenders().find((item) => item.track?.kind === "audio");
    if (!envio?.getParameters) return;
    try {
      const params = envio.getParameters();
      const codigos = params.encodings?.length ? params.encodings : [{}];
      codigos[0].maxBitrate = 32000;
      params.encodings = codigos;
      await envio.setParameters(params);
    } catch {
      /* El celular usa el audio que ya negoció. */
    }
  }

  function alternarAltavoz() {
    if (fase !== "activa" && fase !== "llamando") return;
    altavoz = !altavoz;
    avisarAudio(true);
    publicar();
  }

  function alternarSilencio() {
    if (fase !== "activa") return;
    silenciado = !silenciado;
    local?.getAudioTracks().forEach((track) => {
      track.enabled = !silenciado;
    });
    publicar();
  }

  function colgar() {
    if (fase === "entrante") {
      rechazar();
      return;
    }
    if (fase === "idle") return;
    enviarSala({ tipo: "colgar", de: yo });
    terminar("");
  }

  function terminar(texto) {
    window.clearTimeout(timer);
    window.clearInterval(reintento);
    respondiendo = false;
    local?.getTracks().forEach((track) => track.stop());
    local = null;
    pc?.close();
    pc = null;
    pendientes = [];
    silenciado = false;
    altavoz = false;
    if (sala) {
      supabase.removeChannel(sala);
      sala = null;
    }
    const aviso = texto;
    otro = null;
    salaId = "";
    fase = "idle";
    publicar(aviso);
  }

  return {
    invitar,
    aceptar,
    rechazar,
    colgar,
    alternarSilencio,
    alternarAltavoz,
    cerrar() {
      terminar("");
      supabase.removeChannel(entrada);
    },
  };
}
