import { AUDIO_SEGUNDOS } from "../shared/ajustes.js";
import { prepararMicrofono } from "./microfono.js";

function mimeGrabacion() {
  if (typeof MediaRecorder === "undefined") return "";
  if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) return "audio/webm;codecs=opus";
  if (MediaRecorder.isTypeSupported("audio/mp4")) return "audio/mp4";
  if (MediaRecorder.isTypeSupported("audio/webm")) return "audio/webm";
  return "";
}

export function crearGrabacion({ alTiempo, maxSegundos = AUDIO_SEGUNDOS } = {}) {
  let rec = null;
  let stream = null;
  let partes = [];
  let reloj = 0;
  let inicio = 0;

  function cerrarMic() {
    window.clearInterval(reloj);
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
  }

  return {
    async empezar() {
      await prepararMicrofono({ abrirAjustes: true });
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Este celular no puede grabar audio.");
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      const mime = mimeGrabacion();
      rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      partes = [];
      rec.ondataavailable = (event) => {
        if (event.data?.size) partes.push(event.data);
      };
      inicio = Date.now();
      rec.start();
      reloj = window.setInterval(() => {
        const segundos = Math.floor((Date.now() - inicio) / 1000);
        alTiempo?.(segundos);
      }, 250);
    },
    segundos() {
      return inicio ? Math.floor((Date.now() - inicio) / 1000) : 0;
    },
    tope() {
      return maxSegundos;
    },
    detener() {
      window.clearInterval(reloj);
      if (!rec || rec.state === "inactive") {
        cerrarMic();
        return Promise.resolve(null);
      }
      const tipo = rec.mimeType || "audio/webm";
      return new Promise((resolve) => {
        rec.onstop = () => {
          cerrarMic();
          const blob = new Blob(partes, { type: tipo });
          const ext = tipo.includes("mp4") ? "mp4" : "webm";
          resolve(new File([blob], `voz.${ext}`, { type: tipo.split(";")[0] || "audio/webm" }));
        };
        rec.stop();
      });
    },
    cancelar() {
      if (rec && rec.state !== "inactive") rec.stop();
      cerrarMic();
      rec = null;
    },
  };
}
