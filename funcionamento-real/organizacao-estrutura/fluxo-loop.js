// K-ONECTOR:copia-total:sincronizar — botão/fluxo que cria tudo em cascata, loop automático sozinho, segue uma ordem mas sem ordem específica: qualquer ponto atualiza todos.
// GENESIS cria prompt -> K-O.D cria linguagem/código -> K-ONECTOR conecta -> K-LONE clona/cópia -> ESCRITUARIO atualiza/envia -> ARMAGEDOM confere -> K-TP testa (motor K-OSMOS) -> volta, sempre.
const ETAPAS=[['GENESIS','cria prompt'],['K-O.D','cria linguagem/código'],['K-ONECTOR','conecta tudo'],['K-LONE','clona/cria cópia'],['ESCRITUARIO','atualiza/envia'],['ARMAGEDOM','confere/cofre'],['K-TP','testa'],['K-OSMOS','motor do teste']];
let volta=0;function cascata(){volta++;const log=ETAPAS.map(([ia,f])=>({ia,funcao:f,volta,quando:new Date().toISOString()}));
 localStorage.setItem('korvil-fluxo-loop',JSON.stringify(log));document.dispatchEvent(new CustomEvent('korvil-cascata',{detail:log}));return log}
function loopAutomatico(segundos=180){cascata();return setInterval(cascata,segundos*1000)}
