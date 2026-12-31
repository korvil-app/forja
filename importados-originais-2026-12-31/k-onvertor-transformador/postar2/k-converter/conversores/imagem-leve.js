/* K-converter · conversores: imagem leve em várias formas (peso) */
"use strict";
async function imagePreset(file, format, quality, width){
  const blob = await convertImage(file, format, quality, width);
  return { blob, ext: format, isImage: true };
}
async function imageGrayLight(file, quality, width){
  const src = await loadImageSource(file);
  const sw = src.width || src.naturalWidth, sh = src.height || src.naturalHeight;
  const scale = width > 0 && width < sw ? width / sw : 1;
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(sw * scale)); c.height = Math.max(1, Math.round(sh * scale));
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(src, 0, 0, c.width, c.height);
  const d = ctx.getImageData(0, 0, c.width, c.height), p = d.data;
  for(let i = 0; i < p.length; i += 4){
    const g = Math.round(p[i] * .299 + p[i+1] * .587 + p[i+2] * .114);
    p[i] = p[i+1] = p[i+2] = g;
  }
  ctx.putImageData(d, 0, 0);
  return { blob: await canvasToBlob(c, "image/jpeg", quality), ext: "jpg", isImage: true };
}
async function imageIco(file, size){
  const png = await convertImage(file, "png", 1, size);
  const bytes = new Uint8Array(await png.arrayBuffer());
  const head = new Uint8Array(22), v = new DataView(head.buffer);
  v.setUint16(2, 1, true); v.setUint16(4, 1, true);
  head[6] = size >= 256 ? 0 : size; head[7] = head[6];
  v.setUint16(10, 1, true); v.setUint16(12, 32, true);
  v.setUint32(14, bytes.length, true); v.setUint32(18, 22, true);
  return { blob: new Blob([head, bytes], { type: "image/x-icon" }), ext: "ico", isImage: true };
}
async function imageAvif(file, quality, width){
  const src = await loadImageSource(file);
  const sw = src.width || src.naturalWidth, sh = src.height || src.naturalHeight;
  const scale = width > 0 && width < sw ? width / sw : 1;
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(sw * scale)); c.height = Math.max(1, Math.round(sh * scale));
  c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
  const blob = await canvasToBlob(c, "image/avif", quality);
  if(blob.type !== "image/avif") throw new Error("Este navegador não gera AVIF. Use WebP leve.");
  return { blob, ext: "avif", isImage: true };
}
