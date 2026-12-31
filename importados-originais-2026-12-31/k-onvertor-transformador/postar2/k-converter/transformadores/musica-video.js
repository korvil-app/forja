/* K-converter · transformadores: música/áudio virar vídeo e imagem */
"use strict";
function drawWave(ctx, peaks, w, h, title, progress){
  ctx.fillStyle = "#050208"; ctx.fillRect(0, 0, w, h);
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#7b2ff7"); grad.addColorStop(1, "#00d4ff");
  ctx.fillStyle = grad;
  const bw = w / peaks.length;
  peaks.forEach((p, i) => {
    const bh = Math.max(2, p * h * .62);
    ctx.globalAlpha = progress === undefined || i / peaks.length <= progress ? 1 : .28;
    ctx.fillRect(i * bw + 1, (h - bh) / 2, Math.max(1, bw - 2), bh);
  });
  ctx.globalAlpha = 1; ctx.fillStyle = "#fff";
  ctx.font = "bold " + Math.round(h * .07) + "px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(title.slice(0, 42), w / 2, h * .14, w * .92);
}
function audioPeaks(audio, count){
  const ch = audio.channels[0], peaks = [], step = Math.max(1, Math.floor(ch.length / count));
  for(let i = 0; i < count; i++){
    let max = 0;
    for(let j = i * step; j < Math.min(ch.length, (i + 1) * step); j += 16)
      max = Math.max(max, Math.abs(ch[j]));
    peaks.push(max);
  }
  return peaks;
}
async function audioToWaveImage(file, width){
  const audio = await decodeAudio(file);
  const w = width > 0 ? width : 1280, h = Math.round(w * 9 / 16);
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  drawWave(c.getContext("2d"), audioPeaks(audio, 140), w, h, stemOf(file.name));
  return { blob: await canvasToBlob(c, "image/png"), ext: "png", isImage: true };
}
async function audioToSpectrumImage(file, width){
  const audio = await decodeAudio(file);
  const w = width > 0 ? width : 1280, h = Math.round(w * 9 / 16);
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#050208"; ctx.fillRect(0, 0, w, h);
  const ch = audio.channels[0], cols = 96, rows = 48, fftSize = 1024;
  for(let x = 0; x < cols; x++){
    const start = Math.floor(ch.length * x / cols);
    for(let y = 0; y < rows; y++){
      let re = 0, im = 0;
      const freq = 2 * Math.PI * (y + 1) / fftSize;
      for(let n = 0; n < fftSize; n += 4){
        const s = ch[start + n] || 0;
        re += s * Math.cos(freq * n); im -= s * Math.sin(freq * n);
      }
      const mag = Math.min(1, Math.sqrt(re * re + im * im) / 28);
      ctx.fillStyle = "hsl(" + (280 - mag * 100) + ",100%," + (8 + mag * 55) + "%)";
      ctx.fillRect(x * w / cols, h - (y + 1) * h / rows, w / cols + 1, h / rows + 1);
    }
  }
  ctx.fillStyle = "#fff"; ctx.font = "bold " + Math.round(h * .06) + "px sans-serif";
  ctx.textAlign = "center"; ctx.fillText(stemOf(file.name).slice(0, 42), w / 2, h * .1, w * .92);
  return { blob: await canvasToBlob(c, "image/png"), ext: "png", isImage: true };
}
async function audioToVideo(file, quality, width){
  const audio = await decodeAudio(file);
  const w = width > 0 ? width : 1280, h = Math.round(w * 9 / 16 / 2) * 2;
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const ctx = c.getContext("2d"), peaks = audioPeaks(audio, 140);
  drawWave(ctx, peaks, w, h, stemOf(file.name), 0);
  const AC = window.AudioContext || window.webkitAudioContext;
  const ac = new AC();
  try{
    const buffer = ac.createBuffer(audio.channels.length, audio.channels[0].length, audio.sampleRate);
    audio.channels.forEach((ch, i) => buffer.copyToChannel(ch, i));
    const dest = ac.createMediaStreamDestination();
    const src = ac.createBufferSource(); src.buffer = buffer; src.connect(dest);
    const stream = c.captureStream(30);
    dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
    const mime = pickRecorderMime(true);
    if(mime === null) throw new Error("Este navegador não grava vídeo (sem MediaRecorder).");
    const blob = await recordStream(stream, mime, bitrateFor(w, h, quality), async () => {
      src.start();
      const t0 = performance.now();
      while(performance.now() - t0 < audio.duration * 1000){
        drawWave(ctx, peaks, w, h, stemOf(file.name),
          (performance.now() - t0) / (audio.duration * 1000));
        await sleep(100);
      }
    });
    return { blob, ext: extForMime(mime, "webm"), isVideo: true };
  }finally{ if(ac.close) ac.close().catch(() => {}); }
}
