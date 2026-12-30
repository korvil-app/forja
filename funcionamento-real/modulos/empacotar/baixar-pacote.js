import {salvar,ler,corrigirTexto,identificarArquivo} from "../../nucleo.js";
export const funcao="baixar-pacote",categoria="empacotar",dona="FORJA";
export function executar(entrada=""){const texto=corrigirTexto(entrada);const registro={funcao,categoria,dona,entrada:texto,quando:new Date().toISOString(),arquivo:identificarArquivo(funcao+".txt",texto)};const h=ler("forja:empacotar:baixar-pacote",[]);h.push(registro);salvar("forja:empacotar:baixar-pacote",h.slice(-200));return{ok:true,dona,categoria,funcao,resultado:"baixar pacote: "+(texto||"pronto"),registro}}
export function historico(){return ler("forja:empacotar:baixar-pacote",[])}
