export const CONSULT_SECONDS = 300;

// Keep a single timeline so a medicine and its instructions stay together.
async function compressSpeech(samples) {
  const { Mp3Encoder } = await import("@breezystack/lamejs");
  const encoder = new Mp3Encoder(1, 16000, 48);
  const chunks = [];
  const block = 1152 * 32;
  for (let start = 0; start < samples.length; start += block) {
    const pcm = Int16Array.from(
      samples.subarray(start, start + block),
      (x) => Math.min(1, Math.max(-1, x)) * 32767,
    );
    chunks.push(encoder.encodeBuffer(pcm));
    if (start % (block * 8) === 0)
      await new Promise((resolve) => setTimeout(resolve, 0));
  }
  chunks.push(encoder.flush());
  return new Blob(chunks, { type: "audio/mpeg" });
}

export async function capture(level, done) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true },
  });
  let ctx;
  try {
    ctx = new AudioContext();
    await ctx.resume();
    const input = ctx.createMediaStreamSource(stream),
      meter = ctx.createAnalyser();
    input.connect(meter);
    const bytes = new Uint8Array(512);
    const interval = setInterval(() => {
      meter.getByteTimeDomainData(bytes);
      level(Math.min(1, Math.max(...bytes.map((v) => Math.abs(v - 128))) / 42));
    }, 80);
    const rec = new MediaRecorder(stream, { audioBitsPerSecond: 64000 });
    const parts = [];
    rec.ondataavailable = (e) => parts.push(e.data);
    rec.onstop = async () => {
      clearInterval(interval);
      stream.getTracks().forEach((t) => t.stop());
      try {
        const audio = await new OfflineAudioContext(
          1,
          1,
          16000,
        ).decodeAudioData(await new Blob(parts).arrayBuffer());
        const offline = new OfflineAudioContext(
          1,
          Math.ceil(audio.duration * 16000),
          16000,
        );
        const source = offline.createBufferSource();
        source.buffer = audio;
        source.connect(offline.destination);
        source.start();
        const samples = (await offline.startRendering()).getChannelData(0);
        if (samples.length > 120 * 16000) {
          done(await compressSpeech(samples));
          return;
        }
        const wav = new ArrayBuffer(44 + samples.length * 2),
          view = new DataView(wav);
        const tag = (i, s) =>
          [...s].forEach((x, j) => view.setUint8(i + j, x.charCodeAt(0)));
        tag(0, "RIFF");
        tag(8, "WAVEfmt ");
        tag(36, "data");
        for (const [i, v] of [
          [4, wav.byteLength - 8],
          [16, 16],
          [24, 16000],
          [28, 32000],
          [40, wav.byteLength - 44],
        ])
          view.setUint32(i, v, true);
        for (const [i, v] of [
          [20, 1],
          [22, 1],
          [32, 2],
          [34, 16],
        ])
          view.setUint16(i, v, true);
        samples.forEach((x, i) =>
          view.setInt16(44 + i * 2, Math.min(1, Math.max(-1, x)) * 32767, true),
        );
        done(new Blob([wav], { type: "audio/wav" }));
      } catch {
        done(null);
      } finally {
        ctx.close();
      }
    };
    rec.start();
    return () => {
      if (rec.state !== "inactive") rec.stop();
    };
  } catch (e) {
    stream.getTracks().forEach((t) => t.stop());
    ctx?.close();
    throw e;
  }
}
