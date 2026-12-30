import {salvar,ler,corrigirTexto,identificarArquivo} from "../../nucleo.js";
export const funcao="importar-lote",categoria="importar",dona="FORJA";
export function executar(entrada=""){const texto=corrigirTexto(entrada);const registro={funcao,categoria,dona,entrada:texto,quando:new Date().toISOString(),arquivo:identificarArquivo(funcao+".txt",texto)};const h=ler("forja:importar:importar-lote",[]);h.push(registro);salvar("forja:importar:importar-lote",h.slice(-200));return{ok:true,dona,categoria,funcao,resultado:"importar lote: "+(texto||"pronto"),registro}}
export function historico(){return ler("forja:importar:importar-lote",[])}
