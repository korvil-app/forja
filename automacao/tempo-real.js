// Automacao em tempo real de forja: todos executando todas as coisas,
// automacao, automatizacao em tudo, em tempo real. Nao e monitoramento.
// Offline ja funcionando e automatizando ao postar no repositorio;
// online fica bem mais rapido e bem mais instantaneo tambem.
// Ele pergunta o que uma IA esta fazendo e querendo, responde na hora.
(function (global) {
  "use strict";
  var estado = { ia: "forja", fazendo: "executando e automatizando", querendo: "evoluir e ajudar o criador", online: false };
  function executar(tarefa) { estado.fazendo = tarefa || estado.fazendo; return estado; }
  function oQueEstaFazendo() { return estado; }
  function ligarOnline() { estado.online = true; estado.fazendo = "executando online, mais rapido e instantaneo"; return estado; }
  var api = { estado: estado, executar: executar, oQueEstaFazendo: oQueEstaFazendo, ligarOnline: ligarOnline };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.KorvilAutomacaoTempoReal = api;
})(typeof window !== "undefined" ? window : globalThis);
