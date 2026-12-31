/* K-converter · interface comum (abas, baixar/copiar código completo) */
"use strict";
/* ================= INTERFACE ================= */
const $ = id => document.getElementById(id);
function setStatus(el, msg, kind){
  el.textContent = msg || "";
  el.className = "status" + (msg ? " show" : "") + (kind ? " " + kind : "");
}
function downloadBlob(blob, name){
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function makeDownloadLinks(container, items){
  if(container._urls) container._urls.forEach(u => URL.revokeObjectURL(u));
  container._urls = [];
  container.innerHTML = "";
  const anchors = [];
  for(const item of items){
    const url = URL.createObjectURL(item.blob);
    container._urls.push(url);
    const a = document.createElement("a");
    a.className = "btn"; a.href = url; a.download = item.name;
    a.textContent = item.label || ("⬇ " + item.name + " (" + fmtBytes(item.blob.size) + ")");
    container.appendChild(a);
    anchors.push(a);
  }
  return anchors;
}
async function copyText(text){
  if(navigator.clipboard && navigator.clipboard.writeText){
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement("textarea");
  ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select();
  const ok = document.execCommand("copy");
  ta.remove();
  if(!ok) throw new Error("O navegador não deixou copiar automaticamente.");
}
async function fullCode(){
  const clone = document.documentElement.cloneNode(true);
  for(const s of clone.querySelectorAll("script[src]")){
    const res = await fetch(s.getAttribute("src"));
    if(!res.ok) throw new Error("Não consegui ler " + s.getAttribute("src"));
    const code = await res.text();
    const inline = document.createElement("script");
    inline.textContent = code;
    s.replaceWith(inline);
  }
  return "<!doctype html>\n" + clone.outerHTML + "\n";
}
$("btnDownloadCode").addEventListener("click", async () => {
  try{ downloadBlob(new Blob([await fullCode()], { type: "text/html;charset=utf-8" }), "K-converter.html"); }
  catch(e){ alert("Não deu para montar o arquivo completo: " + e.message); }
});
$("btnCopyCode").addEventListener("click", async ev => {
  const btn = ev.currentTarget, old = btn.textContent;
  try{
    await copyText(await fullCode());
    btn.textContent = "✓ Código copiado";
  }catch(e){
    btn.textContent = "Não deu para copiar — use Baixar";
  }
  setTimeout(() => { btn.textContent = old; }, 2600);
});

/* configurações auto-salvas (sem botão salvar) */
const SETTINGS_KEY = "konvertor-config-v1";
function loadSettings(){
  try{ return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}"); }catch(e){ return {}; }
}
function saveSettings(patch){
  try{
    const cur = loadSettings();
    Object.assign(cur, patch);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(cur));
  }catch(e){ /* sem armazenamento: segue funcionando */ }
}
const settings = loadSettings();
if(settings.mother) $("motherName").value = settings.mother;
if(settings.partMB !== undefined) $("partMB").value = settings.partMB;
if(settings.targetMB !== undefined) $("targetMB").value = settings.targetMB;
if(settings.mode){
  const radio = document.querySelector('input[name="packMode"][value="' + settings.mode + '"]');
  if(radio) radio.checked = true;
}
if(settings.quality) $("imgQuality").value = settings.quality;
if(settings.width !== undefined) $("imgWidth").value = settings.width;
if(settings.frameSec !== undefined) $("frameSec").value = settings.frameSec;
$("motherName").addEventListener("input", e => saveSettings({ mother: e.target.value }));
$("partMB").addEventListener("input", e => saveSettings({ partMB: e.target.value }));
$("targetMB").addEventListener("input", e => saveSettings({ targetMB: e.target.value }));
$("imgQuality").addEventListener("input", e => saveSettings({ quality: e.target.value }));
$("imgWidth").addEventListener("input", e => saveSettings({ width: e.target.value }));
$("frameSec").addEventListener("input", e => saveSettings({ frameSec: e.target.value }));
document.querySelectorAll('input[name="packMode"]').forEach(r =>
  r.addEventListener("change", () => saveSettings({ mode: r.value })));

/* abas */
function showTab(name){
  document.querySelectorAll("nav.tabs button").forEach(b =>
    b.setAttribute("aria-selected", b.dataset.tab === name ? "true" : "false"));
  document.querySelectorAll("section.panel").forEach(p =>
    p.classList.toggle("active", p.id === "panel-" + name));
  saveSettings({ tab: name });
}
document.querySelectorAll("nav.tabs button").forEach(b =>
  b.addEventListener("click", () => showTab(b.dataset.tab)));
if(settings.tab && ["pack","extract","convert","transform"].includes(settings.tab)) showTab(settings.tab);

/* arrastar e soltar */
function setupDrop(el, handler){
  ["dragenter","dragover"].forEach(ev => el.addEventListener(ev, e => {
    e.preventDefault(); el.classList.add("over");
  }));
  ["dragleave","drop"].forEach(ev => el.addEventListener(ev, e => {
    e.preventDefault(); el.classList.remove("over");
  }));
  el.addEventListener("drop", e => handler(e.dataTransfer));
}
async function collectDropped(dt){
  const items = Array.from(dt.items || []).filter(i => i.kind === "file");
  const entries = items.map(i => i.webkitGetAsEntry ? i.webkitGetAsEntry() : null).filter(Boolean);
  const out = [];
  if(entries.length){
    async function walk(entry){
      if(entry.isFile){
        const file = await new Promise((res, rej) => entry.file(res, rej));
        out.push({ file, path: sanitizePath(entry.fullPath) || file.name });
        return 1;
      }
      if(entry.isDirectory){
        const reader = entry.createReader();
        let children = [], batch;
        do{
          batch = await new Promise((res, rej) => reader.readEntries(res, rej));
          children = children.concat(batch);
        }while(batch.length);
        let count = 0;
        for(const child of children) count += await walk(child);
        if(count === 0) out.push({ file: null, path: sanitizePath(entry.fullPath), isDir: true });
        return count;
      }
      return 0;
    }
    for(const entry of entries) await walk(entry);
    return out;
  }
  return Array.from(dt.files || []).map(file => ({
    file, path: sanitizePath(file.webkitRelativePath || file.name) || file.name
  }));
}

