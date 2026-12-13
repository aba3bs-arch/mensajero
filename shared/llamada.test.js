import { describe, expect, it } from "vitest";
import { capturaVoz, mejorarSdp } from "./llamada.js";

describe("audio de la llamada", () => {
  it("pide voz mono con cancelación de eco y sin subir el ruido", () => {
    const audio = capturaVoz();
    expect(audio.echoCancellation.ideal).toBe(true);
    expect(audio.noiseSuppression.ideal).toBe(true);
    expect(audio.autoGainControl.ideal).toBe(false);
    expect(audio.channelCount.ideal).toBe(1);
  });

  it("apaga el ruido de fondo en el audio opus", () => {
    const sdp = "v=0\r\na=rtpmap:111 opus/48000/2\r\na=fmtp:111 minptime=10;useinbandfec=1\r\n";
    const mejor = mejorarSdp(sdp);
    expect(mejor).toContain("usedtx=1");
    expect(mejor).toContain("stereo=0");
    expect(mejor).toContain("maxaveragebitrate=32000");
    expect(mejor).toContain("useinbandfec=1");
    expect(mejorarSdp(mejor)).toBe(mejor);
    expect(mejorarSdp("v=0\r\n")).toBe("v=0\r\n");
  });
});
