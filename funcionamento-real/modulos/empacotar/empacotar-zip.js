import {salvar,ler,corrigirTexto,identificarArquivo} from "../../nucleo.js";
export const funcao="empacotar-zip",categoria="empacotar",dona="FORJA";
export function executar(entrada=""){const texto=corrigirTexto(entrada);const registro={funcao,categoria,dona,entrada:texto,quando:new Date().toISOString(),arquivo:identificarArquivo(funcao+".txt",texto)};const h=ler("forja:empacotar:empacotar-zip",[]);h.push(registro);salvar("forja:empacotar:empacotar-zip",h.slice(-200));return{ok:true,dona,categoria,funcao,resultado:"empacotar zip: "+(texto||"pronto"),registro}}
export function historico(){return ler("forja:empacotar:empacotar-zip",[])}
