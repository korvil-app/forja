import {salvar,ler,corrigirTexto,identificarArquivo} from "../../nucleo.js";
export const funcao="gerar-instalador",categoria="construir",dona="FORJA";
export function executar(entrada=""){const texto=corrigirTexto(entrada);const registro={funcao,categoria,dona,entrada:texto,quando:new Date().toISOString(),arquivo:identificarArquivo(funcao+".txt",texto)};const h=ler("forja:construir:gerar-instalador",[]);h.push(registro);salvar("forja:construir:gerar-instalador",h.slice(-200));return{ok:true,dona,categoria,funcao,resultado:"gerar instalador: "+(texto||"pronto"),registro}}
export function historico(){return ler("forja:construir:gerar-instalador",[])}
