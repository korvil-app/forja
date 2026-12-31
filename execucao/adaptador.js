// Adaptador original KORVIL — forja/execucao (v2 frente1, offline principal)
// Base opcional online: Pyodide (MPL-2.0). Biblioteca nao copiada.
// Correcao v2: Pyodide e script classico (loadPyodide global), nao modulo ESM — import() da v1 nao servia.
const CDN = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';
const INDEX = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
export function status(){ return {ia:'forja',funcao:'execucao',offlinePrincipal:true,
  exigeDownload:'Pyodide: script+WASM (varios MB) na 1a vez; pacotes extras a parte. Depois cache.',
  semDownload:'executarJS executa; Python nao finge funcionar.'}; }
export async function executarJS(codigo){ const logs=[];
  const consoleFalso={log:(...a)=>logs.push(a.map(String).join(' ')),
    error:(...a)=>logs.push('ERRO: '+a.map(String).join(' '))};
  try{ const fn=new Function('console','"use strict"; return (async()=>{'+codigo+'\n})();');
    const valor=await fn(consoleFalso); return {ok:true,valor:valor??null,logs}; }
  catch(e){ return {ok:false,motivo:String(e),logs}; } }
export async function carregar(){ if(typeof document==='undefined')
    return {ok:false,motivo:'Pyodide aqui e do navegador; neste ambiente use executarJS',fallback:'executarJS'};
  try{ if(!globalThis.loadPyodide) await new Promise((res,rej)=>{ const s=document.createElement('script');
      s.src=CDN; s.onload=res; s.onerror=()=>rej(new Error('falha ao baixar Pyodide')); document.head.append(s); });
    const pyodide=await globalThis.loadPyodide({indexURL:INDEX});
    return {ok:true,fonte:'cdn',modulo:pyodide}; }
  catch(e){ return {ok:false,motivo:String(e),fallback:'executarJS'}; } }
export async function executarPython(pyodide,codigo){ if(!pyodide?.runPythonAsync)
    return {ok:false,motivo:'carregue o Pyodide primeiro (exige download na 1a vez)'};
  try{ return {ok:true,valor:String(await pyodide.runPythonAsync(codigo))}; }
  catch(e){ return {ok:false,motivo:String(e)}; } }
export async function testeOffline(){ const r=await executarJS("console.log('soma'); return 2+3;");
  return {ok:r.ok && r.valor===5 && r.logs[0]==='soma',detalhe:r}; }
