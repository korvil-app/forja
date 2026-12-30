import {salvar,ler,corrigirTexto,identificarArquivo} from "../../nucleo.js";
export const funcao="testar-sintaxe",categoria="testar",dona="FORJA";
export function executar(entrada=""){const texto=corrigirTexto(entrada);const registro={funcao,categoria,dona,entrada:texto,quando:new Date().toISOString(),arquivo:identificarArquivo(funcao+".txt",texto)};const h=ler("forja:testar:testar-sintaxe",[]);h.push(registro);salvar("forja:testar:testar-sintaxe",h.slice(-200));return{ok:true,dona,categoria,funcao,resultado:"testar sintaxe: "+(texto||"pronto"),registro}}
export function historico(){return ler("forja:testar:testar-sintaxe",[])}
