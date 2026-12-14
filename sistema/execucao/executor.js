// Executor do Forja: transforma comando em ação no foco (geração e criação de coisas novas)
const TAREFAS = ["gerar app", "criar jogo", "gerar música"];
async function executar(comando, dados = {}){
  if (!TAREFAS.includes(comando)) return {ok:false, motivo:'comando fora do foco; chamar a IA dona'};
  return {ok:true, comando, dados, quando:new Date().toISOString()};
}
if (typeof module !== 'undefined') module.exports = {executar, TAREFAS};
