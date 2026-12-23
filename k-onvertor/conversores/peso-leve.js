/* K-ONVERTOR · conversores: peso leve (imagem/quadro/áudio) */
"use strict";
/* ================= 3 · CONVERTER ================= */
const IMAGE_EXTS = ["png","jpg","jpeg","webp","gif","bmp","avif","svg","ico"];
const AUDIO_EXTS = ["mp3","wav","ogg","oga","m4a","aac","flac","opus","weba"];
const VIDEO_EXTS = ["mp4","webm","mov","m4v","ogv","mkv","avi"];
const CODE_EXTS = ["txt","log","js","mjs","ts","css","py","java","c","h","cpp","cs","php","rb","go","rs","sh","bat","xml","yml","yaml","toml","ini","sql","kt","swift","lua","pl","r"];
function fileKind(file){
  const ext = extOf(file.name), type = file.type || "";
  if(IMAGE_EXTS.includes(ext) || type.startsWith("image/")) return "imagem";
  if(AUDIO_EXTS.includes(ext) || type.startsWith("audio/")) return "audio";
  if(VIDEO_EXTS.includes(ext) || type.startsWith("video/")) return "video";
  if(ext === "csv" || ext === "tsv") return "csv";
  if(ext === "json") return "json";
  if(ext === "md" || ext === "markdown") return "markdown";
  if(ext === "html" || ext === "htm") return "html";
  if(["docx","xlsx","pptx"].includes(ext)) return "office";
  if(ext === "b64" || ext === "base64") return "base64";
  if(CODE_EXTS.includes(ext) || type.startsWith("text/")) return "texto";
  return "outro";
}
function convertTargets(kind){
  const b64 = ["base64", "Base64 (.txt) — código do arquivo inteiro"];
  switch(kind){
    case "imagem": return [["jpg","Imagem JPG leve"],["webp","Imagem WebP leve"],["png","Imagem PNG"],["video-leve","Vídeo leve WebM/MP4 (imagem ou GIF animado)"], b64];
    case "audio": return [["audio-leve","Áudio leve WebM/Opus (bem menor)"],["wav","Áudio WAV (som inteiro, sem perda nova)"], b64];
    case "video": return [["video-leve","Vídeo leve WebM/MP4 (mesmo vídeo, peso menor)"],["audio-leve","Áudio leve — só o som, bem menor"],["wav","WAV — só o som do vídeo"],["frame-png","Foto PNG do quadro"],["frame-jpg","Foto JPG do quadro"],["gif","GIF animado leve"], b64];
    case "csv": return [["json","JSON"],["csv-html","Tabela HTML"], b64];
    case "json": return [["csv","CSV"],["json-formatado","JSON formatado (organizado)"], b64];
    case "markdown": return [["md-html","HTML (página)"],["pdf","PDF"], b64];
    case "html": return [["texto","Texto puro (.txt)"],["pdf","PDF"], b64];
    case "office": return [["office-texto","Texto puro (.txt)"],["office-html","HTML (página com o texto)"], b64];
    case "base64": return [["arquivo-base64","Arquivo original (decodificar Base64)"]];
    case "texto": return [["texto-html","HTML (página)"],["pdf","PDF"],["arquivo-base64","Arquivo (se o texto for Base64)"], b64];
    default: return [b64];
  }
}
function canvasToBlob(canvas, type, quality){
  return new Promise((res, rej) => {
    canvas.toBlob(blob => blob ? res(blob)
      : rej(new Error("Este navegador não conseguiu gerar " + type + ". Tente PNG ou JPG.")), type, quality);
  });
}
async function loadImageSource(file){
  if(typeof createImageBitmap === "function"){
    try{ return await createImageBitmap(file); }catch(e){ /* tenta pelo elemento img */ }
  }
  const url = URL.createObjectURL(file);
  try{
    const img = new Image();
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = () => rej(new Error("Não consegui abrir esta imagem neste navegador."));
      img.src = url;
    });
    return img;
  }finally{ setTimeout(() => URL.revokeObjectURL(url), 5000); }
}
async function convertImage(file, format, quality, targetWidth){
  const src = await loadImageSource(file);
  const sw = src.width || src.naturalWidth, sh = src.height || src.naturalHeight;
  if(!sw || !sh) throw new Error("Imagem sem tamanho legível.");
  const scale = targetWidth > 0 && targetWidth < sw ? targetWidth / sw : 1;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(sw * scale));
  canvas.height = Math.max(1, Math.round(sh * scale));
  const ctx = canvas.getContext("2d");
  if(format === "jpg"){ ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
  const type = format === "png" ? "image/png" : format === "jpg" ? "image/jpeg" : "image/webp";
  return canvasToBlob(canvas, type, quality);
}
async function decodeAudio(file){
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if(!Ctx) throw new Error("Este navegador não tem AudioContext para ler o som.");
  const ctx = new Ctx();
  try{
    const buffer = await ctx.decodeAudioData(await file.arrayBuffer());
    const channels = [];
    for(let ch = 0; ch < buffer.numberOfChannels; ch++)
      channels.push(Float32Array.from(buffer.getChannelData(ch)));
    return { channels, sampleRate: buffer.sampleRate, duration: buffer.duration };
  }catch(e){
    throw new Error("Não consegui ler o som deste arquivo neste navegador (codec não suportado aqui). Original: " + e.message);
  }finally{
    if(ctx.close) ctx.close().catch(() => {});
  }
}
async function videoFrame(file, seconds, format, quality){
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true; video.playsInline = true; video.preload = "auto"; video.src = url;
  try{
    await new Promise((res, rej) => {
      const timer = setTimeout(() => rej(new Error("O vídeo demorou demais para abrir neste navegador.")), 20000);
      video.onloadedmetadata = () => { clearTimeout(timer); res(); };
      video.onerror = () => { clearTimeout(timer); rej(new Error("Não consegui abrir este vídeo neste navegador (formato/codec).")); };
    });
    const target = Math.max(0, Math.min(seconds || 0, Math.max(0, (video.duration || 0) - 0.05)));
    await new Promise((res, rej) => {
      const timer = setTimeout(() => rej(new Error("Não consegui chegar no quadro pedido do vídeo.")), 20000);
      video.onseeked = () => { clearTimeout(timer); res(); };
      video.currentTime = target;
    });
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    if(!canvas.width) throw new Error("Vídeo sem imagem legível.");
    canvas.getContext("2d").drawImage(video, 0, 0);
    return canvasToBlob(canvas, format === "png" ? "image/png" : "image/jpeg", quality);
  }finally{
    video.removeAttribute("src");
    URL.revokeObjectURL(url);
  }
}

