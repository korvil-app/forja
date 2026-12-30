import {salvar,ler,corrigirTexto,identificarArquivo} from "../../nucleo.js";
export const funcao="conferir-licenca",categoria="importar",dona="FORJA";
export function executar(entrada=""){const texto=corrigirTexto(entrada);const registro={funcao,categoria,dona,entrada:texto,quando:new Date().toISOString(),arquivo:identificarArquivo(funcao+".txt",texto)};const h=ler("forja:importar:conferir-licenca",[]);h.push(registro);salvar("forja:importar:conferir-licenca",h.slice(-200));return{ok:true,dona,categoria,funcao,resultado:"conferir licenca: "+(texto||"pronto"),registro}}
export function historico(){return ler("forja:importar:conferir-licenca",[])}
