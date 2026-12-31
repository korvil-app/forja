/* K-converter · transformadores: dados/texto/legenda extras */
"use strict";
function csvToMarkdown(text){
  const rows = parseCsv(text);
  if(!rows.length) throw new Error("CSV vazio.");
  const cell = v => String(v).replace(/\|/g, "\\|").replace(/\n/g, " ");
  return "| " + rows[0].map(cell).join(" | ") + " |\n| " +
    rows[0].map(() => "---").join(" | ") + " |\n" +
    rows.slice(1).map(r => "| " + rows[0].map((_, i) => cell(r[i] || "")).join(" | ") + " |").join("\n") + "\n";
}
function jsonToMarkdown(text){
  const data = JSON.parse(text);
  if(Array.isArray(data) && data.length && typeof data[0] === "object"){
    const keys = [...new Set(data.flatMap(o => Object.keys(o || {})))];
    return csvToMarkdown([keys.join(",")].concat(
      data.map(o => keys.map(k => csvCell(o ? o[k] : "")).join(","))).join("\n"));
  }
  return "```json\n" + JSON.stringify(data, null, 2) + "\n```\n";
}
function htmlToMarkdown(html){
  return htmlToText(html.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, "\n# $1\n")
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, "\n## $1\n")
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, "\n### $1\n")
    .replace(/<li[^>]*>/gi, "\n- ")
    .replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, "[$2]($1)"));
}
function subtitleConvert(text, toVtt){
  if(toVtt)
    return "WEBVTT\n\n" + text.replace(/\r/g, "")
      .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2")
      .replace(/^\d+\s*\n(?=\d{2}:)/gm, "");
  return text.replace(/^WEBVTT.*\n/, "")
    .replace(/(\d{2}:\d{2}:\d{2})\.(\d{3})/g, "$1,$2").trim() + "\n";
}
async function dadosExtra(file, target){
  const text = await file.text();
  const out = (body, ext, type) => ({ blob: new Blob([body], { type: type || "text/plain;charset=utf-8" }), ext });
  switch(target){
    case "csv-md": return out(csvToMarkdown(text), "md");
    case "json-md": return out(jsonToMarkdown(text), "md");
    case "json-html": return out(textToHtml(JSON.stringify(JSON.parse(text), null, 2), stemOf(file.name)), "html", "text/html;charset=utf-8");
    case "md-txt": return out(htmlToText(mdToHtml(text, "")), "txt");
    case "html-md": return out(htmlToMarkdown(text), "md");
    case "txt-csv": return out(text.split(/\r?\n/).map(l => csvCell(l)).join("\n"), "csv", "text/csv;charset=utf-8");
    case "txt-json": return out(JSON.stringify(text.split(/\r?\n/), null, 2), "json", "application/json");
    case "srt-vtt": return out(subtitleConvert(text, true), "vtt");
    case "vtt-srt": return out(subtitleConvert(text, false), "srt");
    case "hex": {
      const bytes = new Uint8Array(await file.arrayBuffer());
      return out([...bytes].map(b => b.toString(16).padStart(2, "0")).join(" "), "hex.txt");
    }
    case "urlencode": return out(encodeURIComponent(text), "url.txt");
    default: throw new Error("Transformação de dados não conhecida: " + target);
  }
}
