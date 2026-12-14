// Voz do Forja: quem comanda voz e conversa é a K-ONVERSA; aqui só chama
const NOME_FALADO = "Forja"; // nunca falar ponto/traço
function falar(texto){
  if ('speechSynthesis' in window){
    const u = new SpeechSynthesisUtterance(texto); u.lang = 'pt-BR';
    speechSynthesis.speak(u);
  }
}
function escutar(aoOuvir){
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) return null;
  const r = new R(); r.lang='pt-BR'; r.continuous=true;
  r.onresult = e => aoOuvir(e.results[e.results.length-1][0].transcript);
  r.onend = () => { try { r.start(); } catch(e){} }; // standby: religa sozinho
  r.start(); return r;
}
