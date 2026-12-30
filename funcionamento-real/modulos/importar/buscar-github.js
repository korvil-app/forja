import {salvar,ler,corrigirTexto,identificarArquivo} from "../../nucleo.js";
export const funcao="buscar-github",categoria="importar",dona="FORJA";
export function executar(entrada=""){const texto=corrigirTexto(entrada);const registro={funcao,categoria,dona,entrada:texto,quando:new Date().toISOString(),arquivo:identificarArquivo(funcao+".txt",texto)};const h=ler("forja:importar:buscar-github",[]);h.push(registro);salvar("forja:importar:buscar-github",h.slice(-200));return{ok:true,dona,categoria,funcao,resultado:"buscar github: "+(texto||"pronto"),registro}}
export function historico(){return ler("forja:importar:buscar-github",[])}
