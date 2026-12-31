/* K-converter · transformadores: motor arquivo virar outro arquivo (GIF/imagem/vídeo/áudio) */
"use strict";
/* ===== TRANSFORMADOR de tipo + conversor de peso (vídeo/áudio/GIF) ===== */
function pickRecorderMime(video){
  if(typeof MediaRecorder === "undefined") return null;
  const list = video
    ? ["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm","video/mp4"]
    : ["audio/webm;codecs=opus","audio/webm","audio/mp4","audio/ogg;codecs=opus"];
  for(const m of list){ try{ if(MediaRecorder.isTypeSupported(m)) return m; }catch(e){} }
  return "";
}
function recordStream(stream, mime, bitrate, drive){
  return new Promise((resolve, reject) => {
    let rec;
    try{
      rec = new MediaRecorder(stream, Object.assign({},
        mime ? { mimeType: mime } : {},
        bitrate ? { videoBitsPerSecond: bitrate, audioBitsPerSecond: Math.min(bitrate, 96000) } : {}));
    }catch(e){ reject(new Error("Este navegador não grava neste formato: " + e.message)); return; }
    const chunks = [];
    rec.ondataavailable = e => { if(e.data && e.data.size) chunks.push(e.data); };
    rec.onerror = e => reject(new Error("Falha gravando: " + ((e.error && e.error.message) || "erro")));
    rec.onstop = () => resolve(new Blob(chunks, { type: rec.mimeType || mime || "video/webm" }));
    rec.start(250);
    Promise.resolve().then(drive).then(
      () => setTimeout(() => { try{ rec.stop(); }catch(e){} }, 120),
      err => { try{ rec.stop(); }catch(e){} reject(err); });
  });
}
function extForMime(mime, fallback){
  if(!mime) return fallback;
  if(mime.includes("mp4")) return "mp4";
  if(mime.includes("ogg")) return "ogg";
  return "webm";
}
function scaledSize(w, h, targetWidth){
  const maxW = targetWidth > 0 ? targetWidth : 1280;
  const s = w > maxW ? maxW / w : 1;
  return [Math.max(2, Math.round(w * s / 2) * 2), Math.max(2, Math.round(h * s / 2) * 2)];
}
function bitrateFor(w, h, quality){
  const px = w * h;
  const base = px <= 320*240 ? 250000 : px <= 640*480 ? 600000 : px <= 1280*720 ? 1200000 : 2200000;
  return Math.round(base * (0.35 + quality)); /* qualidade 0.1..1 -> leve de verdade */
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function gifToVideo(file, quality, targetWidth){
  if(typeof ImageDecoder === "undefined")
    throw new Error("Este navegador não lê os quadros do GIF (sem ImageDecoder). Use Chrome/Edge atualizados para GIF → vídeo.");
  const dec = new ImageDecoder({ data: await file.arrayBuffer(), type: "image/gif" });
  await dec.tracks.ready;
  const track = dec.tracks.selectedTrack;
  const count = track ? track.frameCount : 0;
  if(!count) throw new Error("GIF sem quadros legíveis.");
  const first = await dec.decode({ frameIndex: 0 });
  const iw = first.image.displayWidth, ih = first.image.displayHeight;
  const [w, h] = scaledSize(iw, ih, targetWidth);
  const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(first.image, 0, 0, w, h); first.image.close();
  const mime = pickRecorderMime(true);
  if(mime === null) throw new Error("Este navegador não grava vídeo (sem MediaRecorder).");
  const stream = canvas.captureStream(30);
  const blob = await recordStream(stream, mime, bitrateFor(w, h, quality), async () => {
    for(let i = 0; i < count; i++){
      const { image } = await dec.decode({ frameIndex: i });
      ctx.drawImage(image, 0, 0, w, h);
      const durMs = Math.max(30, (image.duration || 100000) / 1000);
      image.close();
      await sleep(durMs);
    }
  });
  dec.close();
  return { blob, ext: extForMime(mime, "webm") };
}
async function imageToVideo(file, quality, targetWidth){
  const src = await loadImageSource(file);
  const sw = src.width || src.naturalWidth, sh = src.height || src.naturalHeight;
  const [w, h] = scaledSize(sw, sh, targetWidth);
  const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#050208"; ctx.fillRect(0, 0, w, h);
  ctx.drawImage(src, 0, 0, w, h);
  const mime = pickRecorderMime(true);
  if(mime === null) throw new Error("Este navegador não grava vídeo (sem MediaRecorder).");
  const stream = canvas.captureStream(30);
  const blob = await recordStream(stream, mime, bitrateFor(w, h, quality), async () => {
    for(let t = 0; t < 3000; t += 100){ ctx.drawImage(src, 0, 0, w, h); await sleep(100); }
  });
  return { blob, ext: extForMime(mime, "webm") };
}
function openVideo(file){
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.muted = true; video.playsInline = true; video.preload = "auto"; video.src = url;
    const timer = setTimeout(() => reject(new Error("O vídeo demorou demais para abrir neste navegador.")), 20000);
    video.onloadedmetadata = () => { clearTimeout(timer); resolve({ video, url }); };
    video.onerror = () => { clearTimeout(timer); URL.revokeObjectURL(url);
      reject(new Error("Não consegui abrir este vídeo neste navegador (formato/codec).")); };
  });
}
async function videoToLightVideo(file, quality, targetWidth){
  const { video, url } = await openVideo(file);
  try{
    const [w, h] = scaledSize(video.videoWidth, video.videoHeight, targetWidth);
    const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d");
    const mime = pickRecorderMime(true);
    if(mime === null) throw new Error("Este navegador não grava vídeo (sem MediaRecorder).");
    const stream = canvas.captureStream(30);
    /* som junto, se o navegador deixar capturar do elemento */
    try{
      const AC = window.AudioContext || window.webkitAudioContext;
      if(AC){
        const ac = new AC();
        const dest = ac.createMediaStreamDestination();
        ac.createMediaElementSource(video).connect(dest);
        dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
        video.muted = false; video.volume = 0;
      }
    }catch(e){ /* segue sem som, avisado no nome não — vídeo mudo */ }
    const blob = await recordStream(stream, mime, bitrateFor(w, h, quality), async () => {
      await video.play();
      await new Promise(res => {
        const draw = () => {
          ctx.drawImage(video, 0, 0, w, h);
          if(video.ended || video.paused && video.currentTime >= (video.duration || 0) - 0.05) return res();
          requestAnimationFrame(draw);
        };
        video.onended = res;
        draw();
      });
    });
    return { blob, ext: extForMime(mime, "webm") };
  }finally{ video.removeAttribute("src"); URL.revokeObjectURL(url); }
}
async function audioToLight(file, quality){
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
    const blob = await recordStream(dest.stream, mime, Math.round(32000 + quality * 96000), async () => {
      src.start();
      await sleep(Math.ceil(audio.duration * 1000) + 150);
    });
    return { blob, ext: extForMime(mime, "webm") };
  }finally{ if(ac.close) ac.close().catch(() => {}); }
}
/* GIF encoder próprio (paleta fixa 256 cores + LZW), sem biblioteca externa */
function gifEncode(frames, w, h, delayCs){
  const bytes = [];
  const push = (...b) => bytes.push(...b);
  const pushStr = s => { for(const c of s) bytes.push(c.charCodeAt(0)); };
  pushStr("GIF89a");
  push(w & 255, w >> 8, h & 255, h >> 8, 0xF7, 0, 0);
  for(let i = 0; i < 256; i++){
    const r = (i >> 5) & 7, g = (i >> 2) & 7, b = i & 3;
    push(Math.round(r * 255 / 7), Math.round(g * 255 / 7), Math.round(b * 255 / 3));
  }
  push(0x21, 0xFF, 11); pushStr("NETSCAPE2.0"); push(3, 1, 0, 0, 0); /* loop infinito */
  for(const frame of frames){
    push(0x21, 0xF9, 4, 0, delayCs & 255, delayCs >> 8, 0, 0);
    push(0x2C, 0, 0, 0, 0, w & 255, w >> 8, h & 255, h >> 8, 0, 8);
    const data = lzwGif(frame, 8);
    for(let i = 0; i < data.length; i += 255){
      const chunk = data.slice(i, i + 255);
      push(chunk.length, ...chunk);
    }
    push(0);
  }
  push(0x3B);
  return new Uint8Array(bytes);
}
function lzwGif(indices, minCode){
  const clear = 1 << minCode, eoi = clear + 1;
  let codeSize = minCode + 1, next = eoi + 1;
  let dict = new Map();
  const out = []; let cur = 0, curBits = 0;
  const emit = code => {
    cur |= code << curBits; curBits += codeSize;
    while(curBits >= 8){ out.push(cur & 255); cur >>= 8; curBits -= 8; }
  };
  emit(clear);
  let prefix = [indices[0]];
  for(let i = 1; i < indices.length; i++){
    const k = indices[i];
    const key = prefix.join(",") + "," + k;
    if(dict.has(key)){ prefix.push(k); continue; }
    emit(prefix.length === 1 ? prefix[0] : dict.get(prefix.join(",")));
    if(next < 4096){
      dict.set(key, next++);
      if(next - 1 >= (1 << codeSize) && codeSize < 12) codeSize++;
    }else{
      emit(clear); dict = new Map(); next = eoi + 1; codeSize = minCode + 1;
    }
    prefix = [k];
  }
  emit(prefix.length === 1 ? prefix[0] : dict.get(prefix.join(",")));
  emit(eoi);
  if(curBits > 0) out.push(cur & 255);
  return out;
}
async function videoToGif(file, quality, targetWidth){
  const { video, url } = await openVideo(file);
  try{
    const dur = Math.min(video.duration || 0, 15);
    if(!dur) throw new Error("Vídeo sem duração legível.");
    const fps = quality > 0.7 ? 12 : 8;
    const [w, h] = scaledSize(video.videoWidth, video.videoHeight, targetWidth > 0 ? targetWidth : 480);
    const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const frames = [];
    const total = Math.max(2, Math.floor(dur * fps));
    for(let i = 0; i < total; i++){
      video.currentTime = (i / fps) + 0.01;
      await new Promise((res, rej) => {
        const t = setTimeout(rej, 10000);
        video.onseeked = () => { clearTimeout(t); res(); };
      });
      ctx.drawImage(video, 0, 0, w, h);
      const px = ctx.getImageData(0, 0, w, h).data;
      const idx = new Uint8Array(w * h);
      for(let p = 0, j = 0; p < px.length; p += 4, j++)
        idx[j] = ((px[p] >> 5) << 5) | ((px[p + 1] >> 5) << 2) | (px[p + 2] >> 6);
      frames.push(idx);
    }
    const bytes = gifEncode(frames, w, h, Math.round(100 / fps));
    return { blob: new Blob([bytes], { type: "image/gif" }), ext: "gif" };
  }finally{ video.removeAttribute("src"); URL.revokeObjectURL(url); }
}

async function convertFile(file, target, opts){
  opts = opts || {};
  const stem = stemOf(file.name) || "arquivo";
  const quality = Math.min(1, Math.max(0.1, (opts.quality || 90) / 100));
  if(target === "png" || target === "jpg" || target === "webp"){
    const blob = await convertImage(file, target, quality, opts.width || 0);
    return { blob, name: stem + "." + target, isImage: true };
  }
  if(target === "frame-png" || target === "frame-jpg"){
    const format = target === "frame-png" ? "png" : "jpg";
    const blob = await videoFrame(file, opts.frameSec || 0, format, quality);
    return { blob, name: stem + "-quadro." + format, isImage: true };
  }
  if(target === "video-leve"){
    const kind = fileKind(file);
    const r = extOf(file.name) === "gif" || (file.type || "") === "image/gif"
      ? await gifToVideo(file, quality, opts.width || 0)
      : kind === "imagem" ? await imageToVideo(file, quality, opts.width || 0)
      : await videoToLightVideo(file, quality, opts.width || 0);
    return { blob: r.blob, name: stem + "-leve." + r.ext, isVideo: true };
  }
  if(target === "audio-leve"){
    const r = await audioToLight(file, quality);
    return { blob: r.blob, name: stem + "-leve." + r.ext };
  }
  if(target === "gif"){
    const r = await videoToGif(file, quality, opts.width || 0);
    return { blob: r.blob, name: stem + "-leve.gif", isImage: true };
  }
  if(target === "wav"){
    const audio = await decodeAudio(file);
    return { blob: new Blob([wavBytes(audio.channels, audio.sampleRate)], { type: "audio/wav" }), name: stem + ".wav" };
  }
  const extra = await convertExtra(file, target, opts, quality, stem);
  if(extra) return extra;
  if(target === "base64"){
    const bytes = new Uint8Array(await file.arrayBuffer());
    return { blob: new Blob([bytesToBase64(bytes)], { type: "text/plain;charset=utf-8" }), name: file.name + ".base64.txt" };
  }
  if(target === "arquivo-base64"){
    const bytes = base64ToBytes(await file.text());
    return { blob: new Blob([bytes]), name: safeFileName(opts.b64Name || "arquivo-restaurado.bin") };
  }
  const text = await file.text();
  if(target === "json")
    return { blob: new Blob([csvToJson(text)], { type: "application/json" }), name: stem + ".json" };
  if(target === "csv")
    return { blob: new Blob([jsonToCsv(text)], { type: "text/csv;charset=utf-8" }), name: stem + ".csv" };
  if(target === "json-formatado"){
    let parsed;
    try{ parsed = JSON.parse(text); }catch(e){ throw new Error("JSON inválido: " + e.message); }
    return { blob: new Blob([JSON.stringify(parsed, null, 2) + "\n"], { type: "application/json" }), name: stem + ".json" };
  }
  if(target === "csv-html"){
    const rows = parseCsv(text);
    if(!rows.length) throw new Error("CSV vazio.");
    const head = rows[0].map(c => "<th>" + escapeHtml(c) + "</th>").join("");
    const body = rows.slice(1).map(r => "<tr>" + r.map(c => "<td>" + escapeHtml(c) + "</td>").join("") + "</tr>").join("\n");
    const html = "<!doctype html>\n<html lang=\"pt-BR\">\n<head>\n<meta charset=\"utf-8\">\n<title>" + escapeHtml(stem) +
      "</title>\n</head>\n<body>\n<table border=\"1\">\n<thead><tr>" + head + "</tr></thead>\n<tbody>\n" + body +
      "\n</tbody>\n</table>\n</body>\n</html>\n";
    return { blob: new Blob([html], { type: "text/html;charset=utf-8" }), name: stem + ".html" };
  }
  if(target === "md-html")
    return { blob: new Blob([mdToHtml(text, stem)], { type: "text/html;charset=utf-8" }), name: stem + ".html" };
  if(target === "texto-html")
    return { blob: new Blob([textToHtml(text, stem)], { type: "text/html;charset=utf-8" }), name: stem + ".html" };
  if(target === "texto")
    return { blob: new Blob([htmlToText(text)], { type: "text/plain;charset=utf-8" }), name: stem + ".txt" };
  if(target === "pdf"){
    const kind = fileKind(file);
    const pdfText = kind === "html" ? htmlToText(text) : text;
    return { blob: new Blob([pdfBytes(pdfText, stem)], { type: "application/pdf" }), name: stem + ".pdf" };
  }
  if(target === "office-texto" || target === "office-html"){
    const bytes = new Uint8Array(await file.arrayBuffer());
    const officeText = await officeToText(bytes, extOf(file.name));
    if(target === "office-texto")
      return { blob: new Blob([officeText], { type: "text/plain;charset=utf-8" }), name: stem + ".txt" };
    return { blob: new Blob([textToHtml(officeText, stem)], { type: "text/html;charset=utf-8" }), name: stem + ".html" };
  }
  throw new Error("Conversão não conhecida: " + target);
}
