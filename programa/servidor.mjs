// FORJA programa local — servidor sem dependencias (Node 18+). Uso: node servidor.mjs
import {createServer} from "node:http";import {readFile,writeFile} from "node:fs/promises";
import {extname,join,normalize} from "node:path";import {fileURLToPath} from "node:url";
const RAIZ=fileURLToPath(new URL(".",import.meta.url));const PORTA=process.env.PORTA||4173;
const TIPOS={".html":"text/html;charset=utf-8",".js":"text/javascript",".mjs":"text/javascript",".json":"application/json",".svg":"image/svg+xml",".md":"text/markdown;charset=utf-8",".css":"text/css"};
createServer(async(req,res)=>{
 const url=new URL(req.url,"http://localhost");
 try{
  if(url.pathname==="/api/pedidos"&&req.method==="GET"){res.writeHead(200,{"Content-Type":"application/json"});return res.end(await readFile(join(RAIZ,"pedidos.json"),"utf8"))}
  if(url.pathname==="/api/pedidos"&&req.method==="POST"){let b="";for await(const c of req)b+=c;
    const j=JSON.parse(await readFile(join(RAIZ,"pedidos.json"),"utf8"));j.pedidos.push(JSON.parse(b));
    await writeFile(join(RAIZ,"pedidos.json"),JSON.stringify(j,null,2));
    res.writeHead(200,{"Content-Type":"application/json"});return res.end('{"ok":true}')}
  let p=normalize(decodeURIComponent(url.pathname)).replace(/^\/+/, "");if(!p||p.endsWith("/"))p=join(p,"index.html");
  const arq=join(RAIZ,p);if(!arq.startsWith(RAIZ))throw new Error("fora da pasta");
  res.writeHead(200,{"Content-Type":TIPOS[extname(arq)]||"application/octet-stream"});res.end(await readFile(arq));
 }catch(e){res.writeHead(404,{"Content-Type":"text/plain;charset=utf-8"});res.end("Nao encontrado: "+url.pathname)}
}).listen(PORTA,()=>console.log("FORJA programa local em http://localhost:"+PORTA+"  (Ctrl+C para parar)"));
