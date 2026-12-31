/* K-converter · transformadores: imagem/vídeo/GIF extras */
"use strict";
function frameIndices(canvas){
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const idx = new Uint8Array(canvas.width * canvas.height);
  for(let p = 0, j = 0; p < px.length; p += 4, j++)
    idx[j] = ((px[p] >> 5) << 5) | ((px[p+1] >> 5) << 2) | (px[p+2] >> 6);
  return idx;
}
async function imageToGif(file, width){
  const src = await loadImageSource(file);
  const sw = src.width || src.naturalWidth, sh = src.height || src.naturalHeight;
  const [w, h] = scaledSize(sw, sh, width > 0 ? width : 480);
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const ctx = c.getContext("2d"), frames = [];
  for(let i = 0; i < 24; i++){
    const zoom = 1 + .18 * Math.abs(Math.sin(i / 24 * Math.PI * 2));
    ctx.fillStyle = "#050208"; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(src, w * (1 - zoom) / 2, h * (1 - zoom) / 2, w * zoom, h * zoom);
    frames.push(frameIndices(c));
  }
  return { blob: new Blob([gifEncode(frames, w, h, 8)], { type: "image/gif" }), ext: "gif", isImage: true };
}
async function imageZoomVideo(file, quality, width){
  const src = await loadImageSource(file);
  const sw = src.width || src.naturalWidth, sh = src.height || src.naturalHeight;
  const [w, h] = scaledSize(sw, sh, width);
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  const mime = pickRecorderMime(true);
  if(mime === null) throw new Error("Este navegador não grava vídeo (sem MediaRecorder).");
  const blob = await recordStream(c.captureStream(30), mime, bitrateFor(w, h, quality), async () => {
    const t0 = performance.now();
    while(performance.now() - t0 < 4000){
      const t = (performance.now() - t0) / 4000, zoom = 1 + .25 * t;
      ctx.fillStyle = "#050208"; ctx.fillRect(0, 0, w, h);
      ctx.drawImage(src, w * (1 - zoom) / 2, h * (1 - zoom) / 2, w * zoom, h * zoom);
      await sleep(33);
    }
  });
  return { blob, ext: extForMime(mime, "webm"), isVideo: true };
}
async function videoContactSheet(file, width){
  const { video, url } = await openVideo(file);
  try{
    const cols = 4, rows = 3, tw = width > 0 ? Math.round(width / cols) : 320;
    const th = Math.round(tw * video.videoHeight / video.videoWidth);
    const c = document.createElement("canvas"); c.width = tw * cols; c.height = th * rows;
    const ctx = c.getContext("2d");
    for(let i = 0; i < cols * rows; i++){
      video.currentTime = Math.min((video.duration || 0) * (i + .5) / (cols * rows),
        Math.max(0, (video.duration || 0) - .05));
      await new Promise((res, rej) => {
        const t = setTimeout(rej, 10000);
        video.onseeked = () => { clearTimeout(t); res(); };
      });
      ctx.drawImage(video, (i % cols) * tw, Math.floor(i / cols) * th, tw, th);
    }
    return { blob: await canvasToBlob(c, "image/jpeg", .85), ext: "jpg", isImage: true };
  }finally{ video.removeAttribute("src"); URL.revokeObjectURL(url); }
}
async function gifToPhoto(file, format, quality, width){
  if(typeof ImageDecoder === "undefined")
    throw new Error("Este navegador não lê quadros do GIF (sem ImageDecoder). Use Chrome/Edge atualizados.");
  const dec = new ImageDecoder({ data: await file.arrayBuffer(), type: "image/gif" });
  const { image } = await dec.decode({ frameIndex: 0 });
  const c = document.createElement("canvas");
  c.width = image.displayWidth; c.height = image.displayHeight;
  c.getContext("2d").drawImage(image, 0, 0); image.close(); dec.close();
  const blob = await canvasToBlob(c, "image/png");
  const f = new File([blob], "quadro.png", { type: "image/png" });
  return imagePreset(f, format, quality, width);
}
async function gifFramesZip(file){
  if(typeof ImageDecoder === "undefined")
    throw new Error("Este navegador não lê quadros do GIF (sem ImageDecoder). Use Chrome/Edge atualizados.");
  const dec = new ImageDecoder({ data: await file.arrayBuffer(), type: "image/gif" });
  await dec.tracks.ready;
  const count = Math.min(dec.tracks.selectedTrack.frameCount, 120), entries = [];
  for(let i = 0; i < count; i++){
    const { image } = await dec.decode({ frameIndex: i });
    const c = document.createElement("canvas");
    c.width = image.displayWidth; c.height = image.displayHeight;
    c.getContext("2d").drawImage(image, 0, 0); image.close();
    const blob = await canvasToBlob(c, "image/png");
    entries.push({ name: "quadro-" + String(i + 1).padStart(3, "0") + ".png",
      data: new Uint8Array(await blob.arrayBuffer()) });
  }
  dec.close();
  const zip = await buildZip(entries);
  return { blob: new Blob([zip], { type: "application/zip" }), ext: "zip" };
}
