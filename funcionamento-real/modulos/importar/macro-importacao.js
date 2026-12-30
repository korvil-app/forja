import {salvar,ler,corrigirTexto,identificarArquivo} from "../../nucleo.js";
export const funcao="macro-importacao",categoria="importar",dona="FORJA";
export function executar(entrada=""){const texto=corrigirTexto(entrada);const registro={funcao,categoria,dona,entrada:texto,quando:new Date().toISOString(),arquivo:identificarArquivo(funcao+".txt",texto)};const h=ler("forja:importar:macro-importacao",[]);h.push(registro);salvar("forja:importar:macro-importacao",h.slice(-200));return{ok:true,dona,categoria,funcao,resultado:"macro importacao: "+(texto||"pronto"),registro}}
export function historico(){return ler("forja:importar:macro-importacao",[])}
