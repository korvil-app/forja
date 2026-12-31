/* K-converter · conversores: vídeo e áudio leves em várias formas (peso) */
"use strict";
async function videoPreset(file, width, quality){
  const kind = fileKind(file);
  const r = extOf(file.name) === "gif" ? await gifToVideo(file, quality, width)
    : kind === "imagem" ? await imageToVideo(file, quality, width)
    : await videoToLightVideo(file, quality, width);
  return { blob: r.blob, ext: r.ext, isVideo: true };
}
async function audioBitrate(file, kbps){
  const audio = await decodeAudio(file);
  const AC = window.AudioContext || window.webkitAudioContext;
  const ac = new AC();
  try{
    const buffer = ac.createBuffer(audio.channels.length, audio.channels[0].length, audio.sampleRate);
    audio.channels.forEach((ch, i) => buffer.copyToChannel(ch, i));
    const dest = ac.createMediaStreamDestination();
    const src = ac.createBufferSource(); src.buffer = buffer; src.connect(dest);
    const mime = pickRecorderMime(false);
    if(mime === null) throw new Error("Este navegador não grava áudio (sem MediaRecorder).");
    const blob = await recordStream(dest.stream, mime, kbps * 1000, async () => {
      src.start(); await sleep(Math.ceil(audio.duration * 1000) + 150);
    });
    return { blob, ext: extForMime(mime, "webm") };
  }finally{ if(ac.close) ac.close().catch(() => {}); }
}
function downmixResample(audio, rate){
  const n = audio.channels[0].length, mono = new Float32Array(n);
  for(const ch of audio.channels) for(let i = 0; i < n; i++) mono[i] += ch[i] / audio.channels.length;
  const ratio = audio.sampleRate / rate, out = new Float32Array(Math.floor(n / ratio));
  for(let i = 0; i < out.length; i++) out[i] = mono[Math.floor(i * ratio)];
  return out;
}
async function audioWavLight(file, rate){
  const audio = await decodeAudio(file);
  const mono = downmixResample(audio, rate);
  return { blob: new Blob([wavBytes([mono], rate)], { type: "audio/wav" }), ext: "wav" };
}
async function framePreset(file, format, quality, width, sec){
  const blob = await videoFrame(file, sec || 0, format === "webp" ? "jpg" : format, quality);
  if(format !== "webp" && !width) return { blob, ext: format, isImage: true };
  const f = new File([blob], "quadro." + (format === "webp" ? "jpg" : format), { type: blob.type });
  return imagePreset(f, format, quality, width);
}
