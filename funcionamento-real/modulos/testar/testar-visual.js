import {salvar,ler,corrigirTexto,identificarArquivo} from "../../nucleo.js";
export const funcao="testar-visual",categoria="testar",dona="FORJA";
export function executar(entrada=""){const texto=corrigirTexto(entrada);const registro={funcao,categoria,dona,entrada:texto,quando:new Date().toISOString(),arquivo:identificarArquivo(funcao+".txt",texto)};const h=ler("forja:testar:testar-visual",[]);h.push(registro);salvar("forja:testar:testar-visual",h.slice(-200));return{ok:true,dona,categoria,funcao,resultado:"testar visual: "+(texto||"pronto"),registro}}
export function historico(){return ler("forja:testar:testar-visual",[])}
