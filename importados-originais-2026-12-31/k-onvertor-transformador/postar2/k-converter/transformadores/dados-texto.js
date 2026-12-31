/* K-converter · transformadores: dados/texto/documentos virar outro arquivo */
"use strict";
/* ---------- Texto / dados ---------- */
function parseCsv(text){
  const rows = [];
  let row = [], field = "", inQuotes = false;
  const s = String(text).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  for(let i = 0; i < s.length; i++){
    const ch = s[i];
    if(inQuotes){
      if(ch === '"'){
        if(s[i + 1] === '"'){ field += '"'; i++; }
        else inQuotes = false;
      }else field += ch;
    }else if(ch === '"'){ inQuotes = true; }
    else if(ch === "," || ch === ";"){ row.push(field); field = ""; }
    else if(ch === "\n"){ row.push(field); rows.push(row); row = []; field = ""; }
    else field += ch;
  }
  if(field.length || row.length){ row.push(field); rows.push(row); }
  return rows.filter(r => r.length > 1 || (r[0] !== undefined && r[0] !== ""));
}
function csvToJson(text){
  const rows = parseCsv(text);
  if(!rows.length) throw new Error("CSV vazio.");
  const header = rows[0].map((h, i) => h.trim() || ("coluna" + (i + 1)));
  const out = rows.slice(1).map(r => {
    const obj = {};
    header.forEach((h, i) => { obj[h] = r[i] !== undefined ? r[i] : ""; });
    return obj;
  });
  return JSON.stringify(out, null, 2);
}
function csvCell(v){
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function jsonToCsv(text){
  const data = JSON.parse(text);
  if(!Array.isArray(data) || !data.length) throw new Error("O JSON precisa ser uma lista (de objetos ou de linhas) para virar CSV.");
  if(Array.isArray(data[0])) return data.map(r => r.map(csvCell).join(",")).join("\n") + "\n";
  if(typeof data[0] === "object" && data[0] !== null){
    const keys = [];
    for(const item of data) for(const k of Object.keys(item)) if(!keys.includes(k)) keys.push(k);
    const lines = [keys.map(csvCell).join(",")];
    for(const item of data) lines.push(keys.map(k => csvCell(item[k])).join(","));
    return lines.join("\n") + "\n";
  }
  return data.map(v => csvCell(v)).join("\n") + "\n";
}
function escapeHtml(s){
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function mdInline(s){
  return escapeHtml(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>');
}
function mdToHtml(md, title){
  const lines = String(md).replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let inCode = false, codeBuf = [], listType = null;
  function closeList(){ if(listType){ out.push("</" + listType + ">"); listType = null; } }
  for(const line of lines){
    if(line.trim().startsWith("```")){
      if(inCode){ out.push("<pre><code>" + escapeHtml(codeBuf.join("\n")) + "</code></pre>"); codeBuf = []; inCode = false; }
      else { closeList(); inCode = true; }
      continue;
    }
    if(inCode){ codeBuf.push(line); continue; }
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if(h){ closeList(); out.push("<h" + h[1].length + ">" + mdInline(h[2]) + "</h" + h[1].length + ">"); continue; }
    if(/^\s*(-{3,}|\*{3,})\s*$/.test(line)){ closeList(); out.push("<hr>"); continue; }
    const ul = line.match(/^\s*[-*+]\s+(.*)$/);
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if(ul || ol){
      const type = ul ? "ul" : "ol";
      if(listType !== type){ closeList(); out.push("<" + type + ">"); listType = type; }
      out.push("<li>" + mdInline((ul || ol)[1]) + "</li>");
      continue;
    }
    closeList();
    if(line.trim().startsWith(">")){ out.push("<blockquote>" + mdInline(line.trim().replace(/^>\s?/, "")) + "</blockquote>"); continue; }
    if(!line.trim()) continue;
    out.push("<p>" + mdInline(line) + "</p>");
  }
  if(inCode) out.push("<pre><code>" + escapeHtml(codeBuf.join("\n")) + "</code></pre>");
  closeList();
  return "<!doctype html>\n<html lang=\"pt-BR\">\n<head>\n<meta charset=\"utf-8\">\n<title>" +
    escapeHtml(title || "Documento") + "</title>\n</head>\n<body>\n" + out.join("\n") +
    "\n<scr" + "ipt>\n(function(){var deferred=null;var b=document.createElement(\"button\");b.textContent=\"Instalar app\";document.body.appendChild(b);window.addEventListener(\"beforeinstallprompt\",function(e){e.preventDefault();deferred=e;b.style.display=\"block\"});b.addEventListener(\"click\",function(){if(deferred)deferred.prompt()})})();\n</scr" + "ipt>\n</body>\n</html>\n";
}
function decodeEntities(s){
  return String(s)
    .replace(/&#x([0-9a-fA-F]+);/g, (m, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}
function htmlToText(html){
  let s = String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr|h[1-6]|blockquote|section|article)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<[^>]+>/g, "");
  s = decodeEntities(s);
  return s.split("\n").map(l => l.replace(/[ \t]+/g, " ").trim()).filter((l, i, a) => l || (i > 0 && a[i-1])).join("\n").trim() + "\n";
}
function textToHtml(text, title){
  return "<!doctype html>\n<html lang=\"pt-BR\">\n<head>\n<meta charset=\"utf-8\">\n<title>" +
    escapeHtml(title || "Documento") + "</title>\n</head>\n<body>\n<pre>" +
    escapeHtml(text) + "</pre>\n</body>\n</html>\n";
}
function bytesToBase64(bytes){
  let bin = "";
  const chunk = 0x8000;
  for(let i = 0; i < bytes.length; i += chunk)
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  const b64 = btoa(bin);
  return b64.replace(/(.{76})/g, "$1\n").trim() + "\n";
}
function base64ToBytes(text){
  let s = String(text).trim();
  const comma = s.indexOf(",");
  if(s.startsWith("data:") && comma >= 0) s = s.slice(comma + 1);
  s = s.replace(/\s+/g, "");
  if(!/^[A-Za-z0-9+/]*={0,2}$/.test(s) || s.length % 4 === 1)
    throw new Error("Isso não parece Base64 válido.");
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for(let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
/* PDF simples próprio (texto, várias páginas) */
function pdfBytes(text, title){
  function latin1(s){
    return String(s).split("").map(ch => {
      const c = ch.codePointAt(0);
      if(c < 256) return ch;
      const map = {"—":"-","–":"-","“":'"',"”":'"',"‘":"'","’":"'","…":"...","⚡":""};
      return map[ch] !== undefined ? map[ch] : "?";
    }).join("");
  }
  const rawLines = latin1(text).replace(/\t/g, "    ").split(/\r?\n/);
  const lines = [];
  for(const raw of rawLines){
    if(raw.length <= 95){ lines.push(raw); continue; }
    let rest = raw;
    while(rest.length > 95){
      let cut = rest.lastIndexOf(" ", 95);
      if(cut < 40) cut = 95;
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut).replace(/^ /, "");
    }
    lines.push(rest);
  }
  const perPage = 46, pages = [];
  for(let i = 0; i < lines.length; i += perPage) pages.push(lines.slice(i, i + perPage));
  if(!pages.length) pages.push([""]);
  const objects = [];
  function addObject(content){ objects.push(content); return objects.length; }
  const fontId = 3;
  const pageIds = pages.map((_, i) => 4 + i * 2);
  const contentIds = pages.map((_, i) => 5 + i * 2);
  addObject("<< /Type /Catalog /Pages 2 0 R >>");
  addObject("<< /Type /Pages /Kids [" + pageIds.map(id => id + " 0 R").join(" ") + "] /Count " + pages.length + " >>");
  addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  pages.forEach((pageLines, i) => {
    addObject("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents " + contentIds[i] + " 0 R /Resources << /Font << /F1 " + fontId + " 0 R >> >> >>");
    const esc = s => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    let stream = "BT /F1 11 Tf 50 790 Td 15 TL\n";
    pageLines.forEach((l, j) => { stream += (j ? "T*\n" : "") + "(" + esc(l) + ") Tj\n"; });
    stream += "ET";
    addObject("<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream");
  });
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((content, i) => {
    offsets.push(pdf.length);
    pdf += (i + 1) + " 0 obj\n" + content + "\nendobj\n";
  });
  const xrefPos = pdf.length;
  pdf += "xref\n0 " + (objects.length + 1) + "\n0000000000 65535 f \n";
  for(let i = 1; i <= objects.length; i++) pdf += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
  pdf += "trailer\n<< /Size " + (objects.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xrefPos + "\n%%EOF\n";
  const out = new Uint8Array(pdf.length);
  for(let i = 0; i < pdf.length; i++) out[i] = pdf.charCodeAt(i) & 0xFF;
  return out;
}
/* WAV 16-bit a partir de canais Float32 */
function wavBytes(channels, sampleRate){
  const numCh = channels.length;
  const frames = channels[0].length;
  const dataSize = frames * numCh * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const dv = new DataView(buffer);
  function writeStr(off, s){ for(let i = 0; i < s.length; i++) dv.setUint8(off + i, s.charCodeAt(i)); }
  writeStr(0, "RIFF"); dv.setUint32(4, 36 + dataSize, true); writeStr(8, "WAVE");
  writeStr(12, "fmt "); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true);
  dv.setUint16(22, numCh, true); dv.setUint32(24, sampleRate, true);
  dv.setUint32(28, sampleRate * numCh * 2, true); dv.setUint16(32, numCh * 2, true);
  dv.setUint16(34, 16, true); writeStr(36, "data"); dv.setUint32(40, dataSize, true);
  let off = 44;
  for(let i = 0; i < frames; i++){
    for(let ch = 0; ch < numCh; ch++){
      const s = Math.max(-1, Math.min(1, channels[ch][i]));
      dv.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      off += 2;
    }
  }
  return new Uint8Array(buffer);
}
function transformChannels(channels, op){
  if(op === "reverse") return channels.map(ch => Float32Array.from(ch).reverse());
  const speed = op === "fast" ? 1.5 : op === "slow" ? 0.7 : 1;
  if(speed === 1) return channels;
  return channels.map(ch => {
    const outLen = Math.max(1, Math.floor(ch.length / speed));
    const out = new Float32Array(outLen);
    for(let i = 0; i < outLen; i++){
      const pos = i * speed;
      const i0 = Math.floor(pos), i1 = Math.min(ch.length - 1, i0 + 1);
      const frac = pos - i0;
      out[i] = ch[i0] * (1 - frac) + ch[i1] * frac;
    }
    return out;
  });
}
/* Transformações de texto */
function textTitleCase(s){
  return String(s).toLowerCase().replace(/(^|[\s\-("'])(\p{L})/gu, (m, pre, ch) => pre + ch.toUpperCase());
}
function textCleanSpaces(s){
  return String(s).split("\n").map(l => l.replace(/[ \t]+/g, " ").trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
function textSortLines(s){
  const seen = new Set(), out = [];
  for(const line of String(s).split("\n")){
    const t = line.trim();
    if(!t || seen.has(t)) continue;
    seen.add(t); out.push(t);
  }
  out.sort((a, b) => a.localeCompare(b, "pt-BR"));
  return out.join("\n");
}
function textSummary(s, maxSentences){
  const clean = String(s).replace(/\s+/g, " ").trim();
  const sentences = clean.match(/[^.!?…]+[.!?…]+["')\]]*|\S[^.!?…]*$/g) || [];
  const trimmed = sentences.map(x => x.trim()).filter(x => x.length > 25);
  if(trimmed.length <= (maxSentences || 3)) return clean;
  const stop = new Set("a o e de da do das dos em no na nos nas um uma uns umas para por com sem que se ao aos à às é são foi ser como mais muito já também ou mas".split(" "));
  const freq = new Map();
  for(const w of clean.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []){
    if(w.length < 3 || stop.has(w)) continue;
    freq.set(w, (freq.get(w) || 0) + 1);
  }
  const scored = trimmed.map((sentence, idx) => {
    const words = sentence.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
    let score = 0;
    for(const w of words) score += freq.get(w) || 0;
    return { sentence, idx, score: score / Math.max(1, Math.sqrt(words.length)) };
  });
  return scored.sort((a, b) => b.score - a.score).slice(0, maxSentences || 3)
    .sort((a, b) => a.idx - b.idx).map(x => x.sentence).join(" ");
}
/* DOCX/XLSX/PPTX -> texto (XML de dentro do ZIP deles) */
async function officeToText(bytes, ext){
  const { entries } = parseZip(bytes);
  const byName = new Map(entries.filter(e => !e.isDir).map(e => [e.name, e]));
  async function xmlText(name){
    const entry = byName.get(name);
    if(!entry) return "";
    return TD.decode(await extractEntry(bytes, entry));
  }
  function stripXml(xml, paragraphTags){
    let s = xml;
    for(const tag of paragraphTags) s = s.split("</" + tag + ">").join("\n");
    s = s.replace(/<[^>]+>/g, "");
    return decodeEntities(s).split("\n").map(l => l.trim()).filter(Boolean).join("\n");
  }
  if(ext === "docx"){
    const xml = await xmlText("word/document.xml");
    if(!xml) throw new Error("Não achei word/document.xml — não parece um DOCX válido.");
    return stripXml(xml, ["w:p"]) + "\n";
  }
  if(ext === "pptx"){
    const slides = entries.filter(e => /^ppt\/slides\/slide\d+\.xml$/.test(e.name))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    if(!slides.length) throw new Error("Não achei slides — não parece um PPTX válido.");
    const parts = [];
    for(let i = 0; i < slides.length; i++){
      const xml = TD.decode(await extractEntry(bytes, slides[i]));
      parts.push("--- Slide " + (i + 1) + " ---\n" + stripXml(xml, ["a:p"]));
    }
    return parts.join("\n\n") + "\n";
  }
  if(ext === "xlsx"){
    let shared = [];
    const sharedXml = await xmlText("xl/sharedStrings.xml");
    if(sharedXml){
      shared = Array.from(sharedXml.matchAll(/<si>([\s\S]*?)<\/si>/g)).map(m =>
        decodeEntities(m[1].replace(/<[^>]+>/g, "")));
    }
    const sheets = entries.filter(e => /^xl\/worksheets\/sheet\d+\.xml$/.test(e.name))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    if(!sheets.length) throw new Error("Não achei planilhas — não parece um XLSX válido.");
    const parts = [];
    for(let i = 0; i < sheets.length; i++){
      const xml = TD.decode(await extractEntry(bytes, sheets[i]));
      const rows = Array.from(xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)).map(rowMatch => {
        const cells = Array.from(rowMatch[1].matchAll(/<c([^>]*)>([\s\S]*?)<\/c>/g)).map(cell => {
          const attrs = cell[1], inner = cell[2];
          const v = (inner.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
          const inline = (inner.match(/<t[^>]*>([\s\S]*?)<\/t>/) || [])[1];
          if(/t="s"/.test(attrs) && v !== undefined) return shared[parseInt(v, 10)] || "";
          if(inline !== undefined) return decodeEntities(inline);
          return v !== undefined ? decodeEntities(v) : "";
        });
        return cells.join("\t");
      });
      parts.push("--- Planilha " + (i + 1) + " ---\n" + rows.join("\n"));
    }
    return parts.join("\n\n") + "\n";
  }
  throw new Error("Formato de escritório não suportado: " + ext);
}
/*CORE-END*/
