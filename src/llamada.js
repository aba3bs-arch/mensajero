import { reducirLlamada, salaLlamadaValida } from "../shared/llamada.js";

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

export function crearLlamadas({ supabase, yo, nombre, alCambiar }) {
  let fase = "idle";
  let otro = null;
  let salaId = "";
  let sala = null;
  let pc = null;
  let local = null;
  let pendientes = [];
  let timer = 0;
  let silenciado = false;

  function publicar(texto = "", flujo = null) {
    alCambiar?.({
      fase,
      nombre: otro?.nombre || "",
      de: otro?.id || "",
      sala: salaId,
      silenciado,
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
    if (payload.tipo === "invitar" && fase === "idle") {
      otro = { id: payload.de, nombre: String(payload.nombre || "Empleado").slice(0, 80) };
      salaId = payload.sala;
      poner("entrar");
      timer = window.setTimeout(() => rechazar(), 45000);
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

  async function abrirMic() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("Este celular no puede hacer llamadas.");
    if (local) return;
    local = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  }

  async function invitar(destino) {
    if (fase !== "idle" || !destino?.id || destino.id === yo) return;
    try {
      await abrirMic();
    } catch {
      terminar("El micrófono está bloqueado.");
      return;
    }
    otro = { id: destino.id, nombre: destino.nombre || "Empleado" };
    salaId = crypto.randomUUID();
    poner("invitar");
    try {
      await enviarA(destino.id, {
        tipo: "invitar",
        de: yo,
        nombre,
        sala: salaId,
      });
      timer = window.setTimeout(() => terminar("No contestó"), 45000);
    } catch {
      terminar("No se pudo llamar.");
    }
  }

  async function aceptar() {
    if (fase !== "entrante" || !otro) return;
    window.clearTimeout(timer);
    try {
      await abrirMic();
      await unirSala();
      await prepararPeer(false);
      await enviarA(otro.id, { tipo: "acepto", de: yo, nombre, sala: salaId });
      poner("aceptar");
    } catch {
      terminar("No se pudo contestar.");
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
    pc.onicecandidate = (event) => {
      if (event.candidate) enviarSala({ tipo: "hielo", de: yo, candidate: event.candidate.toJSON() });
    };
    pc.ontrack = (event) => {
      publicar("", event.streams[0]);
    };
    if (ofrezco) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await enviarSala({ tipo: "oferta", de: yo, sdp: pc.localDescription.sdp });
    }
  }

  async function recibirSala(payload) {
    if (!payload || payload.de === yo || !pc) return;
    if (payload.tipo === "oferta") {
      await pc.setRemoteDescription({ type: "offer", sdp: payload.sdp });
      await vaciarHielo();
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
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
    local?.getTracks().forEach((track) => track.stop());
    local = null;
    pc?.close();
    pc = null;
    pendientes = [];
    silenciado = false;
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
    cerrar() {
      terminar("");
      supabase.removeChannel(entrada);
    },
  };
}
