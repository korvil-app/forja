/* K-converter · conversores: documento leve (imagem/PDF) */
"use strict";
async function imageToPdf(file, quality, width){
  const jpg = await convertImage(file, "jpg", quality, width || 1600);
  const bytes = new Uint8Array(await jpg.arrayBuffer());
  const src = await loadImageSource(file);
  const sw = src.width || src.naturalWidth, sh = src.height || src.naturalHeight;
  const scale = width > 0 && width < sw ? width / sw : (1600 < sw ? 1600 / sw : 1);
  const w = Math.max(1, Math.round(sw * scale)), h = Math.max(1, Math.round(sh * scale));
  const enc = new TextEncoder(), parts = [], offsets = [];
  let len = 0;
  const add = data => { const b = typeof data === "string" ? enc.encode(data) : data; parts.push(b); len += b.length; };
  add("%PDF-1.4\n");
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + w + " " + h + "] /Resources << /XObject << /Im 4 0 R >> >> /Contents 5 0 R >>",
    null,
    null
  ];
  objs.forEach((body, i) => {
    offsets[i] = len;
    if(i === 3){
      add("4 0 obj\n<< /Type /XObject /Subtype /Image /Width " + w + " /Height " + h +
        " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + bytes.length + " >>\nstream\n");
      add(bytes); add("\nendstream\nendobj\n");
    }else if(i === 4){
      const content = "q " + w + " 0 0 " + h + " 0 0 cm /Im Do Q";
      add("5 0 obj\n<< /Length " + content.length + " >>\nstream\n" + content + "\nendstream\nendobj\n");
    }else add((i + 1) + " 0 obj\n" + body + "\nendobj\n");
  });
  const xref = len;
  add("xref\n0 6\n0000000000 65535 f \n");
  offsets.forEach(o => add(String(o).padStart(10, "0") + " 00000 n \n"));
  add("trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n");
  return { blob: new Blob(parts, { type: "application/pdf" }), ext: "pdf" };
}
async function pdfToText(file){
  const bytes = new Uint8Array(await file.arrayBuffer());
  const raw = new TextDecoder("latin1").decode(bytes);
  const texts = [];
  const streamRe = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let m;
  while((m = streamRe.exec(raw))){
    let content = m[1];
    const start = m.index + m[0].indexOf(m[1]);
    try{
      const inflated = await gunzipBytes(new Uint8Array(bytes.slice(start, start + m[1].length)));
      content = new TextDecoder("latin1").decode(inflated);
    }catch(e){ try{
      if(typeof DecompressionStream !== "undefined"){
        const s = new Blob([bytes.slice(start, start + m[1].length)]).stream()
          .pipeThrough(new DecompressionStream("deflate"));
        content = new TextDecoder("latin1").decode(await new Response(s).arrayBuffer());
      }
    }catch(e2){} }
    const tj = /\((?:\\.|[^()\\])*\)\s*Tj/g; let t;
    while((t = tj.exec(content)))
      texts.push(t[0].slice(1, t[0].lastIndexOf(")")).replace(/\\([()\\])/g, "$1"));
    const tjArr = /\[([\s\S]*?)\]\s*TJ/g;
    while((t = tjArr.exec(content))){
      const parts = [...t[1].matchAll(/\((?:\\.|[^()\\])*\)/g)].map(x => x[0].slice(1, -1));
      if(parts.length) texts.push(parts.join(""));
    }
  }
  if(!texts.length) throw new Error("Não achei texto legível neste PDF (pode ser imagem escaneada). Não vou inventar texto.");
  return { blob: new Blob([texts.join("\n") + "\n"], { type: "text/plain;charset=utf-8" }), ext: "txt" };
}
