/* K-converter · conversores: tela converter peso */
"use strict";
let convertFileState = null;
function setConvertFile(file){
  convertFileState = file;
  const info = $("convertInfo"), select = $("convertTarget");
  if(!file){ info.classList.add("hidden"); select.disabled = true; $("btnConvert").disabled = true; return; }
  const kind = fileKind(file);
  info.classList.remove("hidden");
  info.innerHTML = "<b>" + escapeHtml(file.name) + "</b> · " + fmtBytes(file.size) + " · tipo: <b>" + escapeHtml(kind) + "</b>" +
    (kind === "outro" ? "<br>Para este tipo, as formas reais aqui são GZIP leve e Base64 (e juntar no ZIP, aba 1). Não vou fingir outra." : "");
  select.innerHTML = "";
  for(const [value, label] of convertTargets(kind)){
    const opt = document.createElement("option");
    opt.value = value; opt.textContent = label;
    select.appendChild(opt);
  }
  select.disabled = false;
  $("btnConvert").disabled = false;
  updateB64Row();
  setStatus($("convertStatus"), "", "");
  $("convertDownloads").innerHTML = "";
  $("convertPreview").style.display = "none";
}
function updateB64Row(){
  $("b64NameRow").classList.toggle("hidden", $("convertTarget").value !== "arquivo-base64");
}
$("convertTarget").addEventListener("change", updateB64Row);
$("btnPickConvert").addEventListener("click", () => $("convertFile").click());
$("convertFile").addEventListener("change", e => { setConvertFile(e.target.files[0] || null); e.target.value = ""; });
setupDrop($("convertDrop"), dt => setConvertFile(dt.files && dt.files[0] ? dt.files[0] : null));
$("btnConvert").addEventListener("click", async () => {
  if(!convertFileState) return;
  const btn = $("btnConvert");
  btn.disabled = true;
  setStatus($("convertStatus"), "Convertendo de verdade…", "busy");
  try{
    const result = await convertFile(convertFileState, $("convertTarget").value, {
      quality: parseFloat($("imgQuality").value) || 90,
      width: parseInt($("imgWidth").value, 10) || 0,
      frameSec: parseFloat($("frameSec").value) || 0,
      b64Name: $("b64Name").value
    });
    makeDownloadLinks($("convertDownloads"), [{ blob: result.blob, name: result.name }]);
    if(result.isImage){
      const img = $("convertPreview");
      img.src = URL.createObjectURL(result.blob);
      img.style.display = "block";
    }else $("convertPreview").style.display = "none";
    downloadBlob(result.blob, result.name);
    setStatus($("convertStatus"),
      "Convertido: " + convertFileState.name + " (" + fmtBytes(convertFileState.size) + ") → " +
      result.name + " (" + fmtBytes(result.blob.size) + "). Baixando agora; o botão também fica abaixo.", "ok");
  }catch(e){
    setStatus($("convertStatus"), "Não deu para converter: " + e.message, "err");
  }finally{ btn.disabled = false; }
});

