import {salvar,ler,corrigirTexto,identificarArquivo} from "../../nucleo.js";
export const funcao="relatorio-teste",categoria="testar",dona="FORJA";
export function executar(entrada=""){const texto=corrigirTexto(entrada);const registro={funcao,categoria,dona,entrada:texto,quando:new Date().toISOString(),arquivo:identificarArquivo(funcao+".txt",texto)};const h=ler("forja:testar:relatorio-teste",[]);h.push(registro);salvar("forja:testar:relatorio-teste",h.slice(-200));return{ok:true,dona,categoria,funcao,resultado:"relatorio teste: "+(texto||"pronto"),registro}}
export function historico(){return ler("forja:testar:relatorio-teste",[])}
