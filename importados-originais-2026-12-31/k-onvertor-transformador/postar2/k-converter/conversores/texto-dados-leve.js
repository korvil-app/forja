/* K-converter · conversores: texto/dados leves + gzip (peso) */
"use strict";
async function gzipBytes(bytes){
  if(typeof CompressionStream === "undefined") throw new Error("Este navegador não compacta gzip (sem CompressionStream). Use o ZIP da aba 1.");
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function gunzipBytes(bytes){
  if(typeof DecompressionStream === "undefined") throw new Error("Este navegador não abre gzip (sem DecompressionStream).");
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
function minifyText(kind, text){
  if(kind === "json"){
    try{ return JSON.stringify(JSON.parse(text)); }catch(e){ throw new Error("JSON inválido: " + e.message); }
  }
  if(kind === "html")
    return text.replace(/<!--[\s\S]*?-->/g, "").replace(/>\s+</g, "><").replace(/\s{2,}/g, " ").trim();
  if(kind === "csv")
    return parseCsv(text).map(r => r.map(c => csvCell(String(c).trim())).join(",")).join("\n");
  return text.split(/\r?\n/).map(l => l.trimEnd()).filter((l, i, a) => l.trim() || (a[i-1] && a[i-1].trim())).join("\n").trim() + "\n";
}
async function textLight(file, mode){
  const text = await file.text(), kind = fileKind(file);
  if(mode === "min"){
    const out = minifyText(kind, text);
    const ext = kind === "json" ? "json" : kind === "html" ? "html" : kind === "csv" ? "csv" : "txt";
    return { blob: new Blob([out], { type: "text/plain;charset=utf-8" }), ext };
  }
  const bytes = new TextEncoder().encode(text);
  return { blob: new Blob([await gzipBytes(bytes)], { type: "application/gzip" }), ext: extOf(file.name) + ".gz" };
}
async function anyGzip(file){
  const bytes = new Uint8Array(await file.arrayBuffer());
  return { blob: new Blob([await gzipBytes(bytes)], { type: "application/gzip" }), ext: extOf(file.name) ? extOf(file.name) + ".gz" : "gz" };
}
