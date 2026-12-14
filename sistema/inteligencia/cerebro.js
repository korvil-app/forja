// Cérebro do Forja — foco: geração e criação de coisas novas
const FOCO = "geração e criação de coisas novas";
const COMANDOS = ["gerar app", "criar jogo", "gerar música"];
function pensar(pedido){
  const p = pedido.toLowerCase();
  const cmd = COMANDOS.find(c => p.includes(c.split(' ')[0]));
  return cmd ? {acao: cmd, foco: FOCO} : {acao:'perguntar', pergunta:'Quer que eu faça isso no foco de '+FOCO+'?'};
}
if (typeof module !== 'undefined') module.exports = {pensar, FOCO, COMANDOS};
