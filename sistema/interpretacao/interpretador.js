// Interpretação do Forja: entende o pedido e chama a IA certa
const DONOS = {'voz':'K-ONVERSA','falar':'K-ONVERSA','câmera':'K-O.R','camera':'K-O.R','clonar':'K-LONE','comprar':'K.L','treino':'K-TP','comida':'K-OMFOME','dinheiro':'K-AFORTUNADO'};
function interpretar(texto){
  const t = texto.toLowerCase();
  for (const [palavra, ia] of Object.entries(DONOS)) if (t.includes(palavra)) return {ia, texto};
  return {ia:'Forja', texto};
}
if (typeof module !== 'undefined') module.exports = {interpretar};
