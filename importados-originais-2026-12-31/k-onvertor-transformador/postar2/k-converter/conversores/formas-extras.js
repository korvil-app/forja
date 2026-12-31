/* K-converter · conversores/transformadores: despacho das formas extras */
"use strict";
async function convertExtra(file, target, opts, quality, stem){
  const width = opts.width || 0;
  const done = r => ({ blob: r.blob, name: stem + "-leve." + r.ext, isImage: r.isImage, isVideo: r.isVideo });
  const doneT = r => ({ blob: r.blob, name: stem + "." + r.ext, isImage: r.isImage, isVideo: r.isVideo });
  let m;
  if((m = target.match(/^(webp|jpg)-(480|720|1080)$/)))
    return done(await imagePreset(file, m[1], m[2] === "480" ? .72 : .82, +m[2]));
  if(target === "miniatura") return done(await imagePreset(file, "webp", .75, 320));
  if(target === "avif") return done(await imageAvif(file, quality, width));
  if(target === "cinza") return done(await imageGrayLight(file, .8, width));
  if(target === "ico") return doneT(await imageIco(file, 64));
  if(target === "pdf-img") return doneT(await imageToPdf(file, quality, width));
  if(target === "pdf-txt") return doneT(await pdfToText(file));
  if((m = target.match(/^video-(240|360|480|720)$/)))
    return done(await videoPreset(file, Math.round(+m[1] * 16 / 9), m[1] === "240" ? .3 : .5));
  if(target === "gif-320"){
    const r = await videoToGif(file, .4, 320);
    return { blob: r.blob, name: stem + "-leve.gif", isImage: true };
  }
  if(target === "frame-webp") return done(await framePreset(file, "webp", quality, width, opts.frameSec));
  if((m = target.match(/^audio-(32|64|96|128)$/))) return done(await audioBitrate(file, +m[1]));
  if((m = target.match(/^wav-(16000|22050)$/))) return done(await audioWavLight(file, +m[1]));
  if(target === "min") return done(await textLight(file, "min"));
  if(target === "gzip"){
    const r = await anyGzip(file);
    return { blob: r.blob, name: file.name + ".gz" };
  }
  if(target === "gunzip"){
    const bytes = await gunzipBytes(new Uint8Array(await file.arrayBuffer()));
    return { blob: new Blob([bytes]), name: file.name.replace(/\.gz$/i, "") || "arquivo-original" };
  }
  if(target === "musica-video") return doneT(await audioToVideo(file, quality, width));
  if(target === "onda-img") return doneT(await audioToWaveImage(file, width));
  if(target === "espectro-img") return doneT(await audioToSpectrumImage(file, width));
  if(target === "zoom-video") return doneT(await imageZoomVideo(file, quality, width));
  if(target === "img-gif") return doneT(await imageToGif(file, width));
  if(target === "folha-quadros") return doneT(await videoContactSheet(file, width));
  if(target === "gif-foto-png") return doneT(await gifToPhoto(file, "png", quality, width));
  if(target === "gif-foto-jpg") return doneT(await gifToPhoto(file, "jpg", quality, width));
  if(target === "gif-quadros") return doneT(await gifFramesZip(file));
  if(["csv-md","json-md","json-html","md-txt","html-md","txt-csv","txt-json","srt-vtt","vtt-srt","hex","urlencode"].includes(target))
    return doneT(await dadosExtra(file, target));
  return null;
}
