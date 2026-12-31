/* K-converter · conversores: tela juntar/compactar e ler/extrair */
"use strict";
/* ================= 1 · JUNTAR E DEIXAR LEVE ================= */
let packItems = [];
function renderPackList(){
  const list = $("packList");
  list.innerHTML = "";
  const total = packItems.reduce((s, i) => s + (i.file ? i.file.size : 0), 0);
  const summary = $("packSummary");
  if(packItems.length){
    summary.classList.remove("hidden");
    summary.innerHTML = "<b>" + packItems.length + " item(ns)</b> · peso original total <b>" + fmtBytes(total) +
      "</b><br>Pastas vazias: arrastando a pasta eu guardo elas também. Pelo botão “Escolher pasta inteira”, o navegador não mostra pastas vazias.";
  }else summary.classList.add("hidden");
  packItems.slice(0, 300).forEach((item, idx) => {
    const li = document.createElement("li");
    li.innerHTML = '<span class="path">' + escapeHtml(item.path) + (item.isDir ? "/ (pasta vazia)" : "") +
      '</span><span class="size">' + (item.file ? fmtBytes(item.file.size) : "") + "</span>";
    const btn = document.createElement("button");
    btn.type = "button"; btn.textContent = "✕"; btn.title = "Tirar da lista";
    btn.addEventListener("click", () => { packItems.splice(idx, 1); renderPackList(); });
    li.appendChild(btn);
    list.appendChild(li);
  });
  if(packItems.length > 300){
    const li = document.createElement("li");
    li.innerHTML = '<span class="path">… e mais ' + (packItems.length - 300) + " item(ns) na lista</span>";
    list.appendChild(li);
  }
}
function addPackItems(items){
  packItems = packItems.concat(items);
  renderPackList();
  setStatus($("packStatus"), items.length + " item(ns) adicionado(s). Total na lista: " + packItems.length + ".", "ok");
}
$("btnPickFiles").addEventListener("click", () => $("packFiles").click());
$("btnPickFolder").addEventListener("click", () => $("packFolder").click());
$("packFiles").addEventListener("change", e => {
  addPackItems(Array.from(e.target.files).map(file => ({ file, path: file.name })));
  e.target.value = "";
});
$("packFolder").addEventListener("change", e => {
  addPackItems(Array.from(e.target.files).map(file => ({
    file, path: sanitizePath(file.webkitRelativePath || file.name) || file.name
  })));
  e.target.value = "";
});
$("btnClearPack").addEventListener("click", () => {
  packItems = []; renderPackList();
  $("packStats").classList.add("hidden"); $("packDownloads").innerHTML = "";
  setStatus($("packStatus"), "Lista limpa.", "");
});
setupDrop($("packDrop"), async dt => {
  try{ addPackItems(await collectDropped(dt)); }
  catch(e){ setStatus($("packStatus"), "Não consegui ler o que foi solto: " + e.message, "err"); }
});
document.querySelectorAll("[data-part]").forEach(btn => btn.addEventListener("click", () => {
  $("partMB").value = btn.dataset.part;
  saveSettings({ partMB: btn.dataset.part });
}));
function statHtml(value, label){
  return '<div class="stat"><div class="v">' + escapeHtml(value) + '</div><div class="l">' + escapeHtml(label) + "</div></div>";
}
$("btnPack").addEventListener("click", async () => {
  const status = $("packStatus");
  if(!packItems.length){ setStatus(status, "Escolha arquivos ou uma pasta primeiro.", "err"); return; }
  const btn = $("btnPack");
  btn.disabled = true;
  $("packDownloads").innerHTML = "";
  try{
    const files = [];
    for(let i = 0; i < packItems.length; i++){
      const item = packItems[i];
      setStatus(status, "Lendo " + (i + 1) + "/" + packItems.length + ": " + item.path, "busy");
      if(item.isDir) files.push({ path: item.path, isDir: true });
      else files.push({
        path: item.path,
        data: new Uint8Array(await item.file.arrayBuffer()),
        mtime: item.file.lastModified
      });
    }
    const mode = document.querySelector('input[name="packMode"]:checked').value;
    const result = await buildPackage(files, $("motherName").value, mode,
      (phase, done, total, name) => setStatus(status, phase + " " + done + "/" + total + ": " + name, "busy"));
    const partMB = parseFloat($("partMB").value) || 0;
    const targetMB = parseFloat($("targetMB").value) || 0;
    let effectiveMB = partMB;
    if(targetMB > 0 && (effectiveMB === 0 || effectiveMB > targetMB)) effectiveMB = targetMB;
    const partSize = effectiveMB > 0 ? Math.max(1024, Math.floor(effectiveMB * MB)) : 0;
    const parts = splitBytes(result.bytes, partSize);
    const baseNameZip = safeFileName(result.mother) + ".zip";
    const downloads = parts.map((part, i) => ({
      blob: new Blob([part], { type: "application/zip" }),
      name: parts.length === 1 ? baseNameZip
        : baseNameZip + "." + String(i + 1).padStart(3, "0")
    }));
    const st = result.stats;
    $("packStats").innerHTML =
      statHtml(fmtBytes(st.totalOriginal), "peso original (" + st.fileCount + " arquivo(s))") +
      statHtml(fmtBytes(st.zipSize), "peso compactado entregue") +
      statHtml(st.savingPct.toFixed(1).replace(".", ",") + "%", "economia sem perder nada") +
      statHtml(String(parts.length), parts.length === 1 ? "parte (arquivo único)" : "partes de até " + fmtBytes(partSize)) +
      statHtml(String(st.repeatedCount), "arquivo(s) repetido(s) idêntico(s)" +
        (st.repeatedCount ? " (" + fmtBytes(st.repeatedBytes) + ")" : "")) +
      statHtml(result.deliveredMode === "leve" ? "Leve máximo" : "Compatível", "modo entregue de verdade");
    $("packStats").classList.remove("hidden");
    const anchors = makeDownloadLinks($("packDownloads"), downloads);
    if(parts.length > 1){
      const all = document.createElement("button");
      all.type = "button"; all.className = "primary";
      all.textContent = "Baixar todas as " + parts.length + " partes";
      all.addEventListener("click", async () => {
        for(const a of anchors){ a.click(); await new Promise(r => setTimeout(r, 450)); }
      });
      $("packDownloads").appendChild(all);
    }
    let msg = "Pronto. " + result.note;
    if(st.lightSize !== null && st.compatSize !== null)
      msg += "\nLeve máximo: " + fmtBytes(st.lightSize) + " · Compatível: " + fmtBytes(st.compatSize) + ".";
    if(parts.length > 1)
      msg += "\nDividido em " + parts.length + " partes de até " + fmtBytes(partSize) +
        " para anexar onde o pesado não cabe. Para abrir: aba “Ler e extrair”, escolhendo todas as partes juntas. Se o navegador pedir permissão para vários downloads, permita — ou baixe parte por parte nos botões.";
    else msg += "\nBaixando o ZIP agora (também fica o botão abaixo).";
    if(targetMB > 0 && result.bytes.length > targetMB * MB && parts.length === 1)
      msg += "\nAtenção: o ZIP (" + fmtBytes(result.bytes.length) + ") passa do peso máximo do lugar (" + targetMB + " MB).";
    setStatus(status, msg, "ok");
    if(parts.length === 1) downloadBlob(downloads[0].blob, downloads[0].name);
  }catch(e){
    setStatus(status, "Não deu: " + e.message, "err");
  }finally{
    btn.disabled = false;
  }
});

/* ================= 2 · LER E EXTRAIR ================= */
let zipFileList = [], zipBytes = null, packageInfo = null, restoredCache = null;
const canPickFolder = typeof window.showDirectoryPicker === "function";
$("extractHow").innerHTML = canPickFolder
  ? "<b>Neste aparelho</b> dá para extrair direto numa pasta que você escolher: crio a pasta mãe e as subpastas dentro dela e escrevo cada arquivo conferido. Também dá para baixar o ZIP restaurado compatível."
  : "<b>Neste aparelho</b> o navegador não deixa escolher pasta para escrever (comum no celular). Então a extração aqui entrega um <b>ZIP restaurado compatível</b>, com a pasta mãe, todas as subpastas e arquivos originais no lugar — é só abrir esse ZIP no gerenciador de arquivos. Não vou fingir que escrevi numa pasta.";
if(!canPickFolder) $("btnExtractFolder").disabled = true;
async function setZipFiles(fileList){
  zipFileList = Array.from(fileList);
  zipBytes = null; packageInfo = null; restoredCache = null;
  $("btnDescribe").disabled = !zipFileList.length;
  $("btnExtractZip").disabled = true;
  if(canPickFolder) $("btnExtractFolder").disabled = true;
  $("extractStats").classList.add("hidden");
  $("extractList").innerHTML = ""; $("restoreList").innerHTML = "";
  setStatus($("restoreStatus"), "", "");
  if(zipFileList.length) await describeZip();
}
$("btnPickZip").addEventListener("click", () => $("zipFiles").click());
$("zipFiles").addEventListener("change", e => { setZipFiles(e.target.files); e.target.value = ""; });
setupDrop($("extractDrop"), dt => setZipFiles(dt.files));
$("btnDescribe").addEventListener("click", describeZip);
async function joinZipParts(){
  const numbered = zipFileList.map(f => ({ file: f, num: partNumber(f.name) }));
  const withNum = numbered.filter(x => x.num !== null);
  let ordered = numbered;
  if(withNum.length){
    if(withNum.length !== numbered.length)
      throw new Error("Misturou partes numeradas com arquivo sem número. Escolha só as partes (.001, .002…) ou só um ZIP.");
    ordered = numbered.slice().sort((a, b) => a.num - b.num);
    const nums = ordered.map(x => x.num);
    const missing = [];
    for(let n = 1; n <= Math.max.apply(null, nums); n++) if(!nums.includes(n)) missing.push(n);
    if(missing.length)
      throw new Error("Falta(m) a(s) parte(s): " + missing.map(n => "." + String(n).padStart(3, "0")).join(", ") + ". Escolha todas as partes juntas.");
    if(new Set(nums).size !== nums.length) throw new Error("Tem parte repetida na escolha. Deixe uma de cada número.");
  }else if(zipFileList.length > 1){
    throw new Error("Vários arquivos sem número de parte. Para juntar partes, os nomes precisam terminar em .001, .002… — ou escolha um ZIP só.");
  }
  const chunks = [];
  for(const x of ordered) chunks.push(new Uint8Array(await x.file.arrayBuffer()));
  return concatBytes(chunks);
}
async function describeZip(){
  const status = $("extractStatus");
  try{
    setStatus(status, "Juntando e lendo " + zipFileList.length + " arquivo(s)…", "busy");
    zipBytes = await joinZipParts();
    packageInfo = await readPackage(zipBytes);
    restoredCache = null;
    const info = packageInfo;
    $("extractStats").innerHTML =
      statHtml(info.typeLabel, "tipo do pacote") +
      statHtml(info.mother || "—", "pasta mãe") +
      statHtml(String(info.items.length), "arquivo(s) original(is)" +
        (info.repeatedCount ? " · " + info.repeatedCount + " repetido(s) restaurado(s)" : "")) +
      statHtml(fmtBytes(info.totalSize), "peso total ao extrair") +
      statHtml(fmtBytes(zipBytes.length), "peso do pacote recebido");
    $("extractStats").classList.remove("hidden");
    const list = $("extractList");
    list.innerHTML = "";
    info.items.slice(0, 300).forEach(item => {
      const li = document.createElement("li");
      li.innerHTML = '<span class="path">' + escapeHtml((info.mother && info.type !== "comum" ? info.mother + "/" : "") + item.path) +
        '</span><span class="size">' + fmtBytes(item.size) + "</span>";
      list.appendChild(li);
    });
    if(info.items.length > 300){
      const li = document.createElement("li");
      li.innerHTML = '<span class="path">… e mais ' + (info.items.length - 300) + " arquivo(s)</span>";
      list.appendChild(li);
    }
    if(info.emptyDirs && info.emptyDirs.length){
      const li = document.createElement("li");
      li.innerHTML = '<span class="path">' + info.emptyDirs.length + " pasta(s) vazia(s) guardada(s): " +
        escapeHtml(info.emptyDirs.slice(0, 5).join(", ")) + (info.emptyDirs.length > 5 ? "…" : "") + "</span>";
      list.appendChild(li);
    }
    $("btnExtractZip").disabled = false;
    if(canPickFolder) $("btnExtractFolder").disabled = false;
    setStatus(status, "Li e descrevi sem extrair nada. " +
      (info.type === "leve"
        ? "É pacote leve máximo: ao extrair aqui, os repetidos voltam em todos os caminhos originais."
        : info.type === "compativel"
          ? "É pacote compatível: qualquer lugar também extrai direto."
          : "ZIP comum: confiro o CRC32 de cada arquivo ao extrair (sem manifesto, não há SHA-256 para conferir)."), "ok");
  }catch(e){
    setStatus(status, "Não deu para ler: " + e.message, "err");
  }
}
async function ensureRestored(){
  if(restoredCache) return restoredCache;
  if(!zipBytes) throw new Error("Escolha e leia o ZIP primeiro.");
  restoredCache = await restorePackage(zipBytes,
    (done, total, name) => setStatus($("restoreStatus"), "Extraindo e conferindo " + done + "/" + total + ": " + name, "busy"));
  renderRestoreReport(restoredCache);
  return restoredCache;
}
function renderRestoreReport(restored){
  const list = $("restoreList");
  list.innerHTML = "";
  restored.files.slice(0, 300).forEach(f => {
    const li = document.createElement("li");
    li.innerHTML = '<span class="path">' + escapeHtml(f.path) + "<br>" +
      (f.ok ? '<span class="oktag">✓ conferido</span>' : '<span class="errtag">✕ ' + escapeHtml(f.error || "erro") + "</span>") +
      '</span><span class="size">' + (f.data ? fmtBytes(f.data.length) : "") + "</span>";
    if(f.ok && f.data){
      const url = URL.createObjectURL(new Blob([f.data]));
      const a = document.createElement("a");
      a.className = "btn small"; a.href = url; a.download = baseName(f.path);
      a.textContent = "⬇";
      a.title = "Baixar este arquivo";
      li.appendChild(a);
    }
    list.appendChild(li);
  });
  if(restored.files.length > 300){
    const li = document.createElement("li");
    li.innerHTML = '<span class="path">… e mais ' + (restored.files.length - 300) + " arquivo(s) no relatório</span>";
    list.appendChild(li);
  }
}
function restoreSummary(restored){
  return restored.okCount + " arquivo(s) conferido(s) e certo(s)" +
    (restored.errorCount ? ", " + restored.errorCount + " com erro (veja a lista)" : ", nenhum erro") +
    (restored.info.manifest ? ". Conferência: CRC32 + SHA-256 do manifesto." : ". Conferência: CRC32.");
}
$("btnExtractZip").addEventListener("click", async () => {
  const btn = $("btnExtractZip");
  btn.disabled = true;
  try{
    const restored = await ensureRestored();
    const okFiles = restored.files.filter(f => f.ok && f.data)
      .map(f => ({ path: f.relPath, data: f.data }));
    (restored.info.emptyDirs || []).forEach(d => okFiles.push({ path: d, isDir: true }));
    if(!okFiles.length) throw new Error("Nenhum arquivo certo para restaurar.");
    const mother = restored.info.mother || "K-converter-restaurado";
    const rebuilt = await buildPackage(okFiles, mother, "compativel");
    downloadBlob(new Blob([rebuilt.bytes], { type: "application/zip" }), safeFileName(mother) + "-restaurado.zip");
    setStatus($("restoreStatus"),
      "ZIP restaurado compatível baixado, com a pasta mãe “" + mother + "”, todas as subpastas e arquivos no lugar.\n" + restoreSummary(restored), "ok");
  }catch(e){
    setStatus($("restoreStatus"), "Não deu: " + e.message, "err");
  }finally{ btn.disabled = false; }
});
$("btnExtractFolder").addEventListener("click", async () => {
  const btn = $("btnExtractFolder");
  btn.disabled = true;
  try{
    const chosen = await window.showDirectoryPicker();
    const restored = await ensureRestored();
    const mother = restored.info.mother || "K-converter-extraido";
    let motherHandle = chosen;
    for(const seg of sanitizePath(mother).split("/").filter(Boolean))
      motherHandle = await motherHandle.getDirectoryHandle(seg, { create: true });
    async function ensureDir(rel){
      let handle = motherHandle;
      for(const seg of sanitizePath(rel).split("/").filter(Boolean))
        handle = await handle.getDirectoryHandle(seg, { create: true });
      return handle;
    }
    for(const d of (restored.info.emptyDirs || [])) await ensureDir(d);
    let written = 0;
    for(const f of restored.files){
      if(!f.ok || !f.data) continue;
      const rel = sanitizePath(f.relPath);
      const slash = rel.lastIndexOf("/");
      const dirHandle = slash >= 0 ? await ensureDir(rel.slice(0, slash)) : motherHandle;
      const fileHandle = await dirHandle.getFileHandle(baseName(rel), { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(f.data);
      await writable.close();
      written++;
      setStatus($("restoreStatus"), "Escrevendo na pasta: " + written + " arquivo(s)… " + rel, "busy");
    }
    setStatus($("restoreStatus"),
      "Extraí de verdade na pasta escolhida, dentro da pasta mãe “" + mother + "”: " + written + " arquivo(s) escrito(s).\n" + restoreSummary(restored), "ok");
  }catch(e){
    if(e && e.name === "AbortError") setStatus($("restoreStatus"), "Você cancelou a escolha da pasta. Nada foi escrito.", "");
    else setStatus($("restoreStatus"), "Não deu: " + e.message, "err");
  }finally{ btn.disabled = false; }
});
