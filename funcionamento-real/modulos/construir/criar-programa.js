import {salvar,ler,corrigirTexto,identificarArquivo} from "../../nucleo.js";
export const funcao="criar-programa",categoria="construir",dona="FORJA";
export function executar(entrada=""){const texto=corrigirTexto(entrada);const registro={funcao,categoria,dona,entrada:texto,quando:new Date().toISOString(),arquivo:identificarArquivo(funcao+".txt",texto)};const h=ler("forja:construir:criar-programa",[]);h.push(registro);salvar("forja:construir:criar-programa",h.slice(-200));return{ok:true,dona,categoria,funcao,resultado:"criar programa: "+(texto||"pronto"),registro}}
export function historico(){return ler("forja:construir:criar-programa",[])}
