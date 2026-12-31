/* K-converter · conversores: ZIP juntar/compactar leve e extrair conferindo */
"use strict";
/*CORE-START*/
const TE = new TextEncoder();
const TD = new TextDecoder("utf-8");
const MB = 1024 * 1024;
const MANIFEST_NAME = "_K-converter-manifesto.json";
const README_NAME = "_LEIA-ME-K-converter.txt";
const DATA_DIR = "_K-converter-dados";

function fmtBytes(n){
  if(n === null || n === undefined || isNaN(n)) return "—";
  if(n < 1024) return n + " B";
  const units = ["KB","MB","GB","TB"];
  let v = n / 1024, i = 0;
  while(v >= 1024 && i < units.length - 1){ v /= 1024; i++; }
  return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)).replace(".", ",") + " " + units[i];
}
function concatBytes(list){
  let total = 0;
  for(const b of list) total += b.length;
  const out = new Uint8Array(total);
  let off = 0;
  for(const b of list){ out.set(b, off); off += b.length; }
  return out;
}
function sanitizePath(p){
  return String(p || "").replace(/\\/g, "/").split("/")
    .filter(seg => seg && seg !== "." && seg !== "..")
    .join("/");
}
function baseName(p){ const s = sanitizePath(p); const i = s.lastIndexOf("/"); return i >= 0 ? s.slice(i + 1) : s; }
function extOf(name){ const b = baseName(name); const i = b.lastIndexOf("."); return i > 0 ? b.slice(i + 1).toLowerCase() : ""; }
function stemOf(name){ const b = baseName(name); const i = b.lastIndexOf("."); return i > 0 ? b.slice(0, i) : b; }
function safeFileName(name){
  return String(name || "arquivo").replace(/[\\/:*?"<>|]/g, "-").trim() || "arquivo";
}

/* ---------- CRC32 ---------- */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for(let n = 0; n < 256; n++){
    let c = n;
    for(let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(bytes){
  let c = 0xFFFFFFFF;
  for(let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

/* ---------- SHA-256 (crypto.subtle; reserva própria se não houver) ---------- */
const SHA_K = [
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
function sha256HexSync(bytes){
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  let h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const bitLen = bytes.length * 8;
  const paddedLen = (((bytes.length + 9 + 63) >> 6) << 6);
  const msg = new Uint8Array(paddedLen);
  msg.set(bytes);
  msg[bytes.length] = 0x80;
  const dv = new DataView(msg.buffer);
  dv.setUint32(paddedLen - 4, bitLen >>> 0);
  dv.setUint32(paddedLen - 8, Math.floor(bitLen / 4294967296));
  const w = new Uint32Array(64);
  for(let block = 0; block < paddedLen; block += 64){
    for(let i = 0; i < 16; i++) w[i] = dv.getUint32(block + i * 4);
    for(let i = 16; i < 64; i++){
      const s0 = rotr(w[i-15],7) ^ rotr(w[i-15],18) ^ (w[i-15] >>> 3);
      const s1 = rotr(w[i-2],17) ^ rotr(w[i-2],19) ^ (w[i-2] >>> 10);
      w[i] = (w[i-16] + s0 + w[i-7] + s1) >>> 0;
    }
    let [a,b,c,d,e,f,g,hh] = h;
    for(let i = 0; i < 64; i++){
      const S1 = rotr(e,6) ^ rotr(e,11) ^ rotr(e,25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + SHA_K[i] + w[i]) >>> 0;
      const S0 = rotr(a,2) ^ rotr(a,13) ^ rotr(a,22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h = [(h[0]+a)>>>0,(h[1]+b)>>>0,(h[2]+c)>>>0,(h[3]+d)>>>0,(h[4]+e)>>>0,(h[5]+f)>>>0,(h[6]+g)>>>0,(h[7]+hh)>>>0];
  }
  return h.map(x => x.toString(16).padStart(8, "0")).join("");
}
async function sha256Hex(bytes){
  if(typeof crypto !== "undefined" && crypto.subtle && crypto.subtle.digest){
    try{
      const buf = await crypto.subtle.digest("SHA-256", bytes);
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
    }catch(e){ /* cai para a reserva */ }
  }
  return sha256HexSync(bytes);
}

/* ---------- deflate / inflate (do próprio navegador) ---------- */
async function streamThrough(bytes, transform){
  const stream = new Blob([bytes]).stream().pipeThrough(transform);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function deflateRaw(bytes){
  if(typeof CompressionStream === "undefined") return null;
  try{ return await streamThrough(bytes, new CompressionStream("deflate-raw")); }
  catch(e){ return null; }
}
async function inflateRaw(bytes){
  if(typeof DecompressionStream === "undefined")
    throw new Error("Este navegador não tem DecompressionStream para abrir ZIP compactado. Tente Chrome/Edge atualizados.");
  return streamThrough(bytes, new DecompressionStream("deflate-raw"));
}

/* ---------- ZIP: escrever ---------- */
function dosDateTime(ms){
  const d = new Date(ms || Date.now());
  const year = Math.max(1980, d.getFullYear());
  const date = ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2);
  return { date, time };
}
/* entries: [{name, data:Uint8Array, mtime}] — nome terminando em "/" é pasta */
async function buildZip(entries, onProgress){
  const locals = [], centrals = [];
  let offset = 0;
  for(let idx = 0; idx < entries.length; idx++){
    const e = entries[idx];
    const isDir = e.name.endsWith("/");
    const name = isDir ? sanitizePath(e.name) + "/" : sanitizePath(e.name);
    const data = e.data || new Uint8Array(0);
    if(data.length > 0xFFFFFFFF) throw new Error("Arquivo maior que 4 GB não cabe neste ZIP do navegador: " + name);
    const crc = crc32(data);
    let method = 0, comp = data;
    if(!isDir && data.length > 32){
      const deflated = await deflateRaw(data);
      if(deflated && deflated.length < data.length){ method = 8; comp = deflated; }
    }
    const nameBytes = TE.encode(name);
    const { date, time } = dosDateTime(e.mtime);
    const versionNeeded = method === 8 ? 20 : 10;
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, versionNeeded, true);
    local.setUint16(6, 0x0800, true); /* UTF-8 */
    local.setUint16(8, method, true);
    local.setUint16(10, time, true);
    local.setUint16(12, date, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, comp.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true);
    local.setUint16(28, 0, true);
    locals.push(new Uint8Array(local.buffer), nameBytes, comp);

    const central = new DataView(new ArrayBuffer(46));
    central.setUint32(0, 0x02014b50, true);
    central.setUint16(4, 20, true);
    central.setUint16(6, versionNeeded, true);
    central.setUint16(8, 0x0800, true);
    central.setUint16(10, method, true);
    central.setUint16(12, time, true);
    central.setUint16(14, date, true);
    central.setUint32(16, crc, true);
    central.setUint32(20, comp.length, true);
    central.setUint32(24, data.length, true);
    central.setUint16(28, nameBytes.length, true);
    central.setUint32(38, isDir ? 0x10 : 0, true); /* atributo de pasta */
    central.setUint32(42, offset, true);
    centrals.push(new Uint8Array(central.buffer), nameBytes);

    offset += 30 + nameBytes.length + comp.length;
    if(offset > 0xFFFFFFFF) throw new Error("Pacote maior que 4 GB não cabe neste ZIP do navegador. Divida em pacotes menores.");
    if(onProgress) onProgress(idx + 1, entries.length, name);
  }
  const centralStart = offset;
  let centralSize = 0;
  for(const c of centrals) centralSize += c.length;
  const eocd = new DataView(new ArrayBuffer(22));
  eocd.setUint32(0, 0x06054b50, true);
  eocd.setUint16(8, entries.length, true);
  eocd.setUint16(10, entries.length, true);
  eocd.setUint32(12, centralSize, true);
  eocd.setUint32(16, centralStart, true);
  return concatBytes([...locals, ...centrals, new Uint8Array(eocd.buffer)]);
}

/* ---------- ZIP: ler ---------- */
function parseZip(bytes){
  if(bytes.length < 22) throw new Error("Arquivo pequeno demais para ser um ZIP.");
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  const minPos = Math.max(0, bytes.length - 22 - 65536);
  for(let i = bytes.length - 22; i >= minPos; i--){
    if(dv.getUint32(i, true) === 0x06054b50 && i + 22 + dv.getUint16(i + 20, true) === bytes.length){ eocd = i; break; }
  }
  if(eocd < 0) throw new Error("Não achei o fim do ZIP. Se são partes (.001, .002…), escolha todas juntas — pode estar faltando uma parte.");
  let count = dv.getUint16(eocd + 10, true);
  let centralSize = dv.getUint32(eocd + 12, true);
  let centralOffset = dv.getUint32(eocd + 16, true);
  if(count === 0xFFFF || centralSize === 0xFFFFFFFF || centralOffset === 0xFFFFFFFF){
    /* ZIP64: localizador logo antes do EOCD */
    const loc = eocd - 20;
    if(loc < 0 || dv.getUint32(loc, true) !== 0x07064b50) throw new Error("ZIP64 sem localizador — não consegui ler.");
    const z64 = Number(dv.getBigUint64(loc + 8, true));
    if(dv.getUint32(z64, true) !== 0x06064b50) throw new Error("ZIP64 inválido — não consegui ler.");
    count = Number(dv.getBigUint64(z64 + 32, true));
    centralSize = Number(dv.getBigUint64(z64 + 40, true));
    centralOffset = Number(dv.getBigUint64(z64 + 48, true));
  }
  const entries = [];
  let p = centralOffset;
  for(let i = 0; i < count; i++){
    if(p + 46 > bytes.length || dv.getUint32(p, true) !== 0x02014b50)
      throw new Error("Diretório central do ZIP quebrado na entrada " + (i + 1) + ".");
    const method = dv.getUint16(p + 10, true);
    const crc = dv.getUint32(p + 16, true);
    let compSize = dv.getUint32(p + 20, true);
    let size = dv.getUint32(p + 24, true);
    const nameLen = dv.getUint16(p + 28, true);
    const extraLen = dv.getUint16(p + 30, true);
    const commentLen = dv.getUint16(p + 32, true);
    let localOffset = dv.getUint32(p + 42, true);
    const name = TD.decode(bytes.subarray(p + 46, p + 46 + nameLen));
    /* extras, incluindo ZIP64 (0x0001) */
    let q = p + 46 + nameLen;
    const extraEnd = q + extraLen;
    while(q + 4 <= extraEnd){
      const id = dv.getUint16(q, true), len = dv.getUint16(q + 2, true);
      if(id === 0x0001){
        let r = q + 4;
        if(size === 0xFFFFFFFF){ size = Number(dv.getBigUint64(r, true)); r += 8; }
        if(compSize === 0xFFFFFFFF){ compSize = Number(dv.getBigUint64(r, true)); r += 8; }
        if(localOffset === 0xFFFFFFFF){ localOffset = Number(dv.getBigUint64(r, true)); r += 8; }
      }
      q += 4 + len;
    }
    entries.push({ name, method, crc, compSize, size, localOffset, isDir: name.endsWith("/") });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return { entries, centralSize, centralOffset };
}
async function extractEntry(bytes, entry){
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const p = entry.localOffset;
  if(p + 30 > bytes.length || dv.getUint32(p, true) !== 0x04034b50)
    throw new Error("Cabeçalho local quebrado: " + entry.name);
  const nameLen = dv.getUint16(p + 26, true);
  const extraLen = dv.getUint16(p + 28, true);
  const start = p + 30 + nameLen + extraLen;
  const comp = bytes.subarray(start, start + entry.compSize);
  if(comp.length < entry.compSize) throw new Error("Arquivo cortado dentro do ZIP: " + entry.name);
  let data;
  if(entry.method === 0) data = new Uint8Array(comp);
  else if(entry.method === 8) data = await inflateRaw(comp);
  else throw new Error("Método de compactação " + entry.method + " não suportado aqui (só store/deflate): " + entry.name);
  return data;
}

/* ---------- Pacote K-converter ---------- */
function dirEntriesFor(mother, relPaths, extraDirs){
  const dirs = new Set([mother + "/"]);
  for(const d of (extraDirs || [])) dirs.add(mother + "/" + d + "/");
  for(const rel of relPaths){
    const parts = rel.split("/");
    for(let i = 1; i < parts.length; i++) dirs.add(mother + "/" + parts.slice(0, i).join("/") + "/");
  }
  return Array.from(dirs).sort().map(name => ({ name, data: new Uint8Array(0) }));
}
function readmeText(manifest){
  const lines = [
    "K-converter — pacote " + (manifest.modo === "leve" ? "LEVE MÁXIMO" : "COMPATÍVEL"),
    "Pasta mãe: " + manifest.pastaMae,
    "Arquivos originais: " + manifest.arquivos.length,
    ""
  ];
  if(manifest.modo === "leve"){
    lines.push(
      "Neste modo, arquivo repetido idêntico foi guardado 1 vez só,",
      "na pasta " + DATA_DIR + ", com o nome sendo o SHA-256 dele.",
      "Para restaurar TODOS os arquivos nos caminhos originais,",
      "abra este ZIP no K-converter, aba 'Ler e extrair'.",
      "O mapa completo de caminhos está em " + MANIFEST_NAME + "."
    );
  }else{
    lines.push(
      "Todos os arquivos originais estão dentro desta pasta,",
      "com as subpastas e os códigos originais.",
      "Qualquer programa de ZIP lê, descreve e extrai direto.",
      "O manifesto " + MANIFEST_NAME + " traz tamanho e SHA-256 de cada um."
    );
  }
  return lines.join("\n") + "\n";
}
/* files: [{path, data:Uint8Array, mtime}] */
async function buildPackage(files, motherRaw, mode, onProgress){
  const mother = sanitizePath(motherRaw) || "K-converter-pacote";
  if(!files.length) throw new Error("Nenhum arquivo escolhido.");
  /* caminhos limpos, sem colisão e sem usar os nomes reservados na raiz */
  const used = new Set([MANIFEST_NAME.toLowerCase(), README_NAME.toLowerCase()]);
  const items = [];
  const emptyDirs = [];
  for(const f of files){
    if(f.isDir){ const d = sanitizePath(f.path); if(d && !emptyDirs.includes(d)) emptyDirs.push(d); continue; }
    let rel = sanitizePath(f.path) || baseName(f.path) || "arquivo";
    if(used.has(rel.toLowerCase()) || rel.toLowerCase().startsWith(DATA_DIR.toLowerCase() + "/")){
      const dot = rel.lastIndexOf("."), slash = rel.lastIndexOf("/");
      rel = dot > slash ? rel.slice(0, dot) + " (K-converter)" + rel.slice(dot) : rel + " (K-converter)";
    }
    let candidate = rel, n = 2;
    while(used.has(candidate.toLowerCase())){
      const dot = rel.lastIndexOf("."), slash = rel.lastIndexOf("/");
      candidate = dot > slash ? rel.slice(0, dot) + " (" + n + ")" + rel.slice(dot) : rel + " (" + n + ")";
      n++;
    }
    used.add(candidate.toLowerCase());
    items.push({ path: candidate, data: f.data, mtime: f.mtime });
  }
  let totalOriginal = 0;
  for(let i = 0; i < items.length; i++){
    items[i].sha256 = await sha256Hex(items[i].data);
    totalOriginal += items[i].data.length;
    if(onProgress) onProgress("Conferindo SHA-256", i + 1, items.length, items[i].path);
  }
  const uniqueBySha = new Map();
  let repeatedCount = 0, repeatedBytes = 0;
  for(const it of items){
    if(uniqueBySha.has(it.sha256)){ repeatedCount++; repeatedBytes += it.data.length; }
    else uniqueBySha.set(it.sha256, it);
  }
  const manifestFiles = items.map(it => ({ caminho: it.path, tamanho: it.data.length, sha256: it.sha256 }));
  function makeManifest(modo){
    return {
      app: "K-converter", versao: 1, modo, pastaMae: mother,
      criadoEm: new Date().toISOString(),
      totalOriginalBytes: totalOriginal,
      pastasVazias: emptyDirs,
      arquivos: manifestFiles
    };
  }
  async function buildCompat(){
    const manifest = makeManifest("compativel");
    const entries = [
      ...dirEntriesFor(mother, items.map(i => i.path).concat(emptyDirs.map(d => d + '/arquivo'))),
      ...items.map(it => ({ name: mother + "/" + it.path, data: it.data, mtime: it.mtime })),
      { name: mother + "/" + MANIFEST_NAME, data: TE.encode(JSON.stringify(manifest, null, 2)) },
      { name: mother + "/" + README_NAME, data: TE.encode(readmeText(manifest)) }
    ];
    const bytes = await buildZip(entries, (done, total, name) => onProgress && onProgress("Compactando compatível", done, total, name));
    return { bytes, manifest };
  }
  async function buildLight(){
    const manifest = makeManifest("leve");
    const uniques = Array.from(uniqueBySha.values());
    const entries = [
      ...dirEntriesFor(mother, emptyDirs.map(d => d + '/arquivo'), [DATA_DIR]),
      ...uniques.map(it => ({ name: mother + "/" + DATA_DIR + "/" + it.sha256, data: it.data, mtime: it.mtime })),
      { name: mother + "/" + MANIFEST_NAME, data: TE.encode(JSON.stringify(manifest, null, 2)) },
      { name: mother + "/" + README_NAME, data: TE.encode(readmeText(manifest)) }
    ];
    const bytes = await buildZip(entries, (done, total, name) => onProgress && onProgress("Compactando leve máximo", done, total, name));
    return { bytes, manifest };
  }
  let delivered, deliveredMode, compatSize = null, lightSize = null, note = "";
  if(mode === "leve"){
    const light = await buildLight();
    const compat = await buildCompat();
    lightSize = light.bytes.length; compatSize = compat.bytes.length;
    if(light.bytes.length < compat.bytes.length){
      delivered = light; deliveredMode = "leve";
      note = "Leve máximo ficou menor de verdade e foi o entregue.";
    }else{
      delivered = compat; deliveredMode = "compativel";
      note = "O leve máximo não ficou menor que o compatível neste caso (repetidos: " + repeatedCount + "), então entreguei o compatível, que é o menor dos dois — e qualquer lugar extrai direto.";
    }
  }else{
    delivered = await buildCompat();
    deliveredMode = "compativel"; compatSize = delivered.bytes.length;
    note = "ZIP compatível: qualquer lugar lê, descreve e extrai direto.";
  }
  const zipSize = delivered.bytes.length;
  return {
    bytes: delivered.bytes,
    manifest: delivered.manifest,
    mother,
    requestedMode: mode,
    deliveredMode,
    note,
    stats: {
      fileCount: items.length,
      uniqueCount: uniqueBySha.size,
      repeatedCount, repeatedBytes,
      totalOriginal, zipSize,
      compatSize, lightSize,
      savingPct: totalOriginal > 0 ? Math.max(0, (1 - zipSize / totalOriginal) * 100) : 0
    }
  };
}
async function readPackage(bytes){
  const { entries } = parseZip(bytes);
  const manifestEntry = entries.find(e => !e.isDir && baseName(e.name) === MANIFEST_NAME);
  let manifest = null;
  if(manifestEntry){
    try{ manifest = JSON.parse(TD.decode(await extractEntry(bytes, manifestEntry))); }
    catch(e){ manifest = null; }
  }
  if(manifest && (manifest.app === "K-converter" || manifest.app === "CONVERSOR" || manifest.app === "K-" + "ONVERTOR") && Array.isArray(manifest.arquivos)){
    const unique = new Set(manifest.arquivos.map(a => a.sha256));
    return {
      type: manifest.modo === "leve" ? "leve" : "compativel",
      typeLabel: manifest.modo === "leve" ? "Pacote leve máximo K-converter" : "Pacote compatível K-converter",
      mother: manifest.pastaMae || "",
      manifest, entries,
      items: manifest.arquivos.map(a => ({ path: a.caminho, size: a.tamanho, sha256: a.sha256 })),
      totalSize: manifest.arquivos.reduce((s, a) => s + (a.tamanho || 0), 0),
      repeatedCount: manifest.arquivos.length - unique.size,
      emptyDirs: Array.isArray(manifest.pastasVazias) ? manifest.pastasVazias : []
    };
  }
  const fileEntries = entries.filter(e => !e.isDir);
  const roots = new Set(fileEntries.map(e => e.name.split("/")[0]));
  const mother = (roots.size === 1 && fileEntries.every(e => e.name.includes("/"))) ? Array.from(roots)[0] : "";
  return {
    type: "comum",
    typeLabel: "ZIP comum (sem manifesto K-converter)",
    mother, manifest: null, entries,
    items: fileEntries.map(e => ({ path: e.name, size: e.size, sha256: null })),
    totalSize: fileEntries.reduce((s, e) => s + e.size, 0),
    repeatedCount: 0,
    emptyDirs: entries.filter(e => e.isDir).map(e => sanitizePath(e.name)).filter(d => d && d !== mother)
      .map(d => mother && d.startsWith(mother + '/') ? d.slice(mother.length + 1) : d)
  };
}
async function restorePackage(bytes, onProgress){
  const info = await readPackage(bytes);
  const files = [];
  async function check(data, expectedSha, entry){
    const crcOk = entry ? (crc32(data) === entry.crc) : true;
    const sha = await sha256Hex(data);
    const shaOk = expectedSha ? (sha === expectedSha) : null;
    return { crcOk, sha, shaOk, ok: crcOk && shaOk !== false };
  }
  if(info.manifest && info.type === "leve"){
    const blobBySha = new Map();
    for(const e of info.entries){
      if(e.isDir) continue;
      const bn = baseName(e.name);
      if(/^[0-9a-f]{64}$/.test(bn) && e.name.includes("/" + DATA_DIR + "/")) blobBySha.set(bn, e);
    }
    const cache = new Map();
    for(let i = 0; i < info.manifest.arquivos.length; i++){
      const a = info.manifest.arquivos[i];
      const outPath = (info.mother ? info.mother + "/" : "") + a.caminho;
      try{
        if(!cache.has(a.sha256)){
          const entry = blobBySha.get(a.sha256);
          if(!entry) throw new Error("Dados do arquivo não estão no pacote (SHA " + a.sha256.slice(0, 12) + "…).");
          const data = await extractEntry(bytes, entry);
          cache.set(a.sha256, { data, entry });
        }
        const { data, entry } = cache.get(a.sha256);
        const v = await check(data, a.sha256, entry);
        files.push({ path: outPath, relPath: a.caminho, data, ok: v.ok && data.length === a.tamanho,
          error: v.ok ? "" : "Conferência falhou (CRC " + (v.crcOk ? "ok" : "ERRO") + ", SHA-256 " + (v.shaOk ? "ok" : "ERRO") + ")" });
      }catch(err){
        files.push({ path: outPath, relPath: a.caminho, data: null, ok: false, error: err.message });
      }
      if(onProgress) onProgress(i + 1, info.manifest.arquivos.length, a.caminho);
    }
  }else if(info.manifest){
    const byName = new Map(info.entries.filter(e => !e.isDir).map(e => [e.name, e]));
    for(let i = 0; i < info.manifest.arquivos.length; i++){
      const a = info.manifest.arquivos[i];
      const entryName = (info.mother ? info.mother + "/" : "") + a.caminho;
      try{
        const entry = byName.get(entryName);
        if(!entry) throw new Error("Arquivo não está dentro do ZIP.");
        const data = await extractEntry(bytes, entry);
        const v = await check(data, a.sha256, entry);
        files.push({ path: entryName, relPath: a.caminho, data, ok: v.ok && data.length === a.tamanho,
          error: v.ok ? "" : "Conferência falhou (CRC " + (v.crcOk ? "ok" : "ERRO") + ", SHA-256 " + (v.shaOk ? "ok" : "ERRO") + ")" });
      }catch(err){
        files.push({ path: entryName, relPath: a.caminho, data: null, ok: false, error: err.message });
      }
      if(onProgress) onProgress(i + 1, info.manifest.arquivos.length, a.caminho);
    }
  }else{
    const fileEntries = info.entries.filter(e => !e.isDir);
    for(let i = 0; i < fileEntries.length; i++){
      const e = fileEntries[i];
      try{
        const data = await extractEntry(bytes, e);
        const v = await check(data, null, e);
        const rel = info.mother && e.name.startsWith(info.mother + "/") ? e.name.slice(info.mother.length + 1) : e.name;
        files.push({ path: e.name, relPath: rel, data, ok: v.ok, error: v.ok ? "" : "CRC32 não confere — arquivo danificado." });
      }catch(err){
        files.push({ path: e.name, relPath: e.name, data: null, ok: false, error: err.message });
      }
      if(onProgress) onProgress(i + 1, fileEntries.length, e.name);
    }
  }
  return {
    info, files,
    okCount: files.filter(f => f.ok).length,
    errorCount: files.filter(f => !f.ok).length
  };
}
function splitBytes(bytes, partSize){
  if(!partSize || partSize <= 0 || bytes.length <= partSize) return [bytes];
  const parts = [];
  for(let off = 0; off < bytes.length; off += partSize) parts.push(bytes.subarray(off, Math.min(bytes.length, off + partSize)));
  return parts;
}
function partNumber(name){
  const m = String(name).match(/\.(\d{1,4})$/);
  return m ? parseInt(m[1], 10) : null;
}

