/* K-converter · transformadores: tela transformar tipo */
"use strict";
/* ===== TRANSFORMAR TIPO (bloco da aba 4) ===== */
function tipoTargets(kind){
  const b64 = ["base64", "Base64 (.txt)"];
  switch(kind){
    case "imagem": return [
      ["video-leve","Vídeo WebM/MP4 (GIF animado mantém a animação)"],
      ["zoom-video","Vídeo com zoom (imagem se mexendo)"],
      ["img-gif","GIF animado com zoom"],
      ["gif-foto-png","Foto PNG do 1º quadro do GIF"],["gif-foto-jpg","Foto JPG do 1º quadro do GIF"],
      ["gif-quadros","ZIP com todos os quadros do GIF (PNG)"],
      ["pdf-img","PDF com a imagem"],["ico","Ícone .ico 64px"],
      ["png","Imagem PNG"],["jpg","Imagem JPG"],["webp","Imagem WebP"],["avif","Imagem AVIF"], b64];
    case "video": return [
      ["gif","GIF animado"],["folha-quadros","Imagem com 12 quadros (folha de contato)"],
      ["frame-png","Foto PNG do quadro"],["frame-jpg","Foto JPG do quadro"],["frame-webp","Foto WebP do quadro"],
      ["video-leve","Vídeo WebM/MP4"],["audio-leve","Áudio — só o som"],["wav","WAV — só o som"], b64];
    case "audio": return [
      ["musica-video","Vídeo com a música (onda animada + som)"],
      ["onda-img","Imagem da onda do som (PNG)"],
      ["espectro-img","Imagem do espectro do som (PNG)"],
      ["audio-leve","Áudio WebM/Opus"],["wav","Áudio WAV"], b64];
    default: return convertTargets(kind);
  }
}
let tipoFileState = null;
function setTipoFile(file){
  tipoFileState = file;
  const info = $("tipoInfo"), select = $("tipoTarget");
  if(!file){ info.classList.add("hidden"); select.disabled = true; $("btnTipo").disabled = true; return; }
  const kind = fileKind(file);
  info.classList.remove("hidden");
  info.innerHTML = "<b>" + escapeHtml(file.name) + "</b> · " + fmtBytes(file.size) + " · tipo: <b>" + escapeHtml(kind) + "</b>";
  select.innerHTML = "";
  for(const [value, label] of tipoTargets(kind)){
    const opt = document.createElement("option");
    opt.value = value; opt.textContent = label;
    select.appendChild(opt);
  }
  select.disabled = false;
  $("btnTipo").disabled = false;
  setStatus($("tipoStatus"), "", "");
  $("tipoDownloads").innerHTML = "";
  $("tipoPreview").style.display = "none";
  $("tipoPreviewImg").style.display = "none";
}
$("btnPickTipo").addEventListener("click", () => $("tipoFile").click());
$("tipoFile").addEventListener("change", e => { setTipoFile(e.target.files[0] || null); e.target.value = ""; });
setupDrop($("tipoDrop"), dt => setTipoFile(dt.files && dt.files[0] ? dt.files[0] : null));
$("btnTipo").addEventListener("click", async () => {
  if(!tipoFileState) return;
  const btn = $("btnTipo");
  btn.disabled = true;
  setStatus($("tipoStatus"), "Transformando de verdade… vídeo e GIF levam o tempo da animação.", "busy");
  try{
    const result = await convertFile(tipoFileState, $("tipoTarget").value, {
      quality: parseFloat($("tipoQuality").value) || 80,
      width: parseInt($("tipoWidth").value, 10) || 0,
      frameSec: 0, b64Name: ""
    });
    makeDownloadLinks($("tipoDownloads"), [{ blob: result.blob, name: result.name }]);
    const pct = tipoFileState.size ? Math.round(result.blob.size * 100 / tipoFileState.size) : 100;
    if(result.isVideo){
      const v = $("tipoPreview");
      v.src = URL.createObjectURL(result.blob);
      v.style.display = "block";
      v.play().catch(() => {});
      $("tipoPreviewImg").style.display = "none";
    }else if(result.isImage){
      const img = $("tipoPreviewImg");
      img.src = URL.createObjectURL(result.blob);
      img.style.display = "block";
      $("tipoPreview").style.display = "none";
    }
    downloadBlob(result.blob, result.name);
    setStatus($("tipoStatus"),
      "Transformado: " + tipoFileState.name + " (" + fmtBytes(tipoFileState.size) + ") → " +
      result.name + " (" + fmtBytes(result.blob.size) + ", " + pct + "% do peso). Baixando agora; o botão também fica abaixo.", "ok");
  }catch(e){
    setStatus($("tipoStatus"), "Não deu para transformar: " + e.message, "err");
  }finally{ btn.disabled = false; }
});
