/* K-converter · transformadores: efeitos de imagem, áudio e texto */
"use strict";
/* ================= 4 · TRANSFORMAR ================= */
/* imagem */
let transformImgFileState = null;
const tCanvas = $("transformCanvas");
function imgFilterString(){
  return "brightness(" + $("bright").value + "%) contrast(" + $("contrast").value +
    "%) saturate(" + $("sat").value + "%)";
}
function updateSliderLabels(){
  $("brightVal").textContent = $("bright").value + "%";
  $("contrastVal").textContent = $("contrast").value + "%";
  $("satVal").textContent = $("sat").value + "%";
  tCanvas.style.filter = imgFilterString();
}
["bright","contrast","sat"].forEach(id => $(id).addEventListener("input", updateSliderLabels));
function setImgOpsEnabled(on){
  document.querySelectorAll("#imgOps button").forEach(b => { b.disabled = !on; });
  $("btnResetImg").disabled = !on;
  $("btnApplyAdjust").disabled = !on;
  $("btnDownloadImg").disabled = !on;
}
async function loadTransformImage(file){
  transformImgFileState = file;
  const src = await loadImageSource(file);
  let w = src.width || src.naturalWidth, h = src.height || src.naturalHeight;
  const maxSide = 6000;
  if(Math.max(w, h) > maxSide){
    const scale = maxSide / Math.max(w, h);
    w = Math.round(w * scale); h = Math.round(h * scale);
    setStatus($("imgStatus"), "Imagem gigante: trabalhei numa cópia de " + w + "×" + h + " para o aparelho não travar.", "");
  }else setStatus($("imgStatus"), "Imagem carregada: " + file.name + " (" + w + "×" + h + "). Toque nos efeitos — eles acumulam. “Restaurar original” volta tudo.", "ok");
  tCanvas.width = w; tCanvas.height = h;
  tCanvas.getContext("2d").drawImage(src, 0, 0, w, h);
  tCanvas.style.display = "block";
  $("bright").value = 100; $("contrast").value = 100; $("sat").value = 100;
  updateSliderLabels();
  setImgOpsEnabled(true);
}
$("btnPickTransformImg").addEventListener("click", () => $("transformImgFile").click());
$("transformImgFile").addEventListener("change", async e => {
  const file = e.target.files[0];
  e.target.value = "";
  if(!file) return;
  try{ await loadTransformImage(file); }
  catch(err){ setStatus($("imgStatus"), "Não deu: " + err.message, "err"); }
});
$("btnResetImg").addEventListener("click", async () => {
  if(transformImgFileState) await loadTransformImage(transformImgFileState);
});
function pixelOp(fn){
  const ctx = tCanvas.getContext("2d");
  const img = ctx.getImageData(0, 0, tCanvas.width, tCanvas.height);
  const d = img.data;
  for(let i = 0; i < d.length; i += 4) fn(d, i);
  ctx.putImageData(img, 0, 0);
}
function redrawWith(transform, newW, newH){
  const temp = document.createElement("canvas");
  temp.width = tCanvas.width; temp.height = tCanvas.height;
  temp.getContext("2d").drawImage(tCanvas, 0, 0);
  tCanvas.width = newW || temp.width;
  tCanvas.height = newH || temp.height;
  const ctx = tCanvas.getContext("2d");
  transform(ctx, temp);
}
document.querySelectorAll("#imgOps button").forEach(btn => btn.addEventListener("click", () => {
  const op = btn.dataset.op;
  try{
    if(op === "pb") pixelOp((d, i) => {
      const g = Math.round(0.299 * d[i] + 0.587 * d[i+1] + 0.114 * d[i+2]);
      d[i] = d[i+1] = d[i+2] = g;
    });
    else if(op === "invert") pixelOp((d, i) => { d[i] = 255 - d[i]; d[i+1] = 255 - d[i+1]; d[i+2] = 255 - d[i+2]; });
    else if(op === "sepia") pixelOp((d, i) => {
      const r = d[i], g = d[i+1], b = d[i+2];
      d[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
      d[i+1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
      d[i+2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
    });
    else if(op === "blur") redrawWith((ctx, temp) => {
      ctx.filter = "blur(3px)";
      ctx.drawImage(temp, 0, 0);
    });
    else if(op === "rotate") redrawWith((ctx, temp) => {
      ctx.translate(tCanvas.width / 2, tCanvas.height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(temp, -temp.width / 2, -temp.height / 2);
    }, tCanvas.height, tCanvas.width);
    else if(op === "mirror") redrawWith((ctx, temp) => {
      ctx.translate(tCanvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(temp, 0, 0);
    });
    else if(op === "square"){
      const side = Math.min(tCanvas.width, tCanvas.height);
      const sx = Math.floor((tCanvas.width - side) / 2), sy = Math.floor((tCanvas.height - side) / 2);
      redrawWith((ctx, temp) => ctx.drawImage(temp, sx, sy, side, side, 0, 0, side, side), side, side);
    }
    setStatus($("imgStatus"), "Efeito aplicado. Pode aplicar outro por cima ou baixar.", "ok");
  }catch(e){
    setStatus($("imgStatus"), "Não deu: " + e.message, "err");
  }
}));
$("btnApplyAdjust").addEventListener("click", () => {
  redrawWith((ctx, temp) => {
    ctx.filter = imgFilterString();
    ctx.drawImage(temp, 0, 0);
  });
  $("bright").value = 100; $("contrast").value = 100; $("sat").value = 100;
  updateSliderLabels();
  setStatus($("imgStatus"), "Brilho/contraste/cor aplicados na imagem.", "ok");
});
$("btnDownloadImg").addEventListener("click", async () => {
  try{
    const out = document.createElement("canvas");
    out.width = tCanvas.width; out.height = tCanvas.height;
    const ctx = out.getContext("2d");
    ctx.filter = imgFilterString();
    ctx.drawImage(tCanvas, 0, 0);
    const blob = await canvasToBlob(out, "image/png");
    const name = stemOf(transformImgFileState ? transformImgFileState.name : "imagem") + "-transformada.png";
    downloadBlob(blob, name);
    setStatus($("imgStatus"), "Imagem transformada baixada: " + name + " (" + fmtBytes(blob.size) + ").", "ok");
  }catch(e){
    setStatus($("imgStatus"), "Não deu: " + e.message, "err");
  }
});
/* áudio */
let transformAudioState = null;
$("btnPickTransformAudio").addEventListener("click", () => $("transformAudioFile").click());
$("transformAudioFile").addEventListener("change", async e => {
  const file = e.target.files[0];
  e.target.value = "";
  if(!file) return;
  setStatus($("audioStatus"), "Lendo o áudio…", "busy");
  try{
    const audio = await decodeAudio(file);
    transformAudioState = { file, audio };
    $("audioInfo").classList.remove("hidden");
    $("audioInfo").innerHTML = "<b>" + escapeHtml(file.name) + "</b> · " +
      audio.duration.toFixed(1).replace(".", ",") + "s · " + audio.channels.length + " canal(is) · " + audio.sampleRate + " Hz";
    document.querySelectorAll("[data-audio-op]").forEach(b => { b.disabled = false; });
    setStatus($("audioStatus"), "Áudio pronto. Escolha a transformação — gera WAV novo para ouvir e baixar.", "ok");
  }catch(err){
    setStatus($("audioStatus"), "Não deu: " + err.message, "err");
  }
});
document.querySelectorAll("[data-audio-op]").forEach(btn => btn.addEventListener("click", () => {
  if(!transformAudioState) return;
  const op = btn.dataset.audioOp;
  const { file, audio } = transformAudioState;
  const channels = transformChannels(audio.channels, op);
  const blob = new Blob([wavBytes(channels, audio.sampleRate)], { type: "audio/wav" });
  const suffix = op === "fast" ? "-rapido-1.5x" : op === "slow" ? "-lento-0.7x" : "-reverso";
  const name = stemOf(file.name) + suffix + ".wav";
  const player = $("audioPreview");
  player.src = URL.createObjectURL(blob);
  player.style.display = "block";
  makeDownloadLinks($("audioDownloads"), [{ blob, name }]);
  setStatus($("audioStatus"), "Transformado: " + name + " (" + fmtBytes(blob.size) + "). Ouça no tocador ou baixe no botão.", "ok");
}));
/* texto */
const TEXT_OPS = {
  upper: s => s.toUpperCase(),
  lower: s => s.toLowerCase(),
  title: textTitleCase,
  summary: s => textSummary(s, 3),
  sort: textSortLines,
  clean: textCleanSpaces
};
document.querySelectorAll("[data-text-op]").forEach(btn => btn.addEventListener("click", () => {
  const input = $("transformText").value;
  if(!input.trim()){ setStatus($("textStatus"), "Escreva ou cole um texto primeiro.", "err"); return; }
  $("transformTextOut").value = TEXT_OPS[btn.dataset.textOp](input);
  setStatus($("textStatus"), "Transformado. O original continua em cima, intacto.", "ok");
}));
$("btnCopyTextOut").addEventListener("click", async () => {
  const out = $("transformTextOut").value;
  if(!out){ setStatus($("textStatus"), "Nada para copiar ainda.", "err"); return; }
  try{ await copyText(out); setStatus($("textStatus"), "Resultado copiado.", "ok"); }
  catch(e){ setStatus($("textStatus"), "Não deu para copiar: " + e.message, "err"); }
});
$("btnDownloadTextOut").addEventListener("click", () => {
  const out = $("transformTextOut").value;
  if(!out){ setStatus($("textStatus"), "Nada para baixar ainda.", "err"); return; }
  downloadBlob(new Blob([out], { type: "text/plain;charset=utf-8" }), "texto-transformado.txt");
  setStatus($("textStatus"), "Resultado baixado.", "ok");
});

