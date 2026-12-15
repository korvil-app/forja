/* Forja — Prompt para app (aprimoramentos-clone-v1)
   Dona do nicho: construção de app/site. Gerador local por modelos e
   palavras-chave: descrever -> projeto HTML/CSS/JS editável, prévia,
   importar/exportar JSON e baixar ZIP (escritor próprio, sem biblioteca).
   Sem fala e sem imagem de câmera aqui: isso é da K-ONVERSA e do K-O.R.
   Código nosso, recriado a partir da ideia de construir por descrição. */
(function (global) {
  'use strict';

  function escapar(texto) {
    return String(texto || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function slug(texto) {
    return String(texto || 'meu-app').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'meu-app';
  }
  function tituloDe(descricao) {
    var limpo = String(descricao || '').trim().replace(/\s+/g, ' ');
    if (!limpo) return 'Meu App';
    var palavras = limpo.split(' ').slice(0, 6).join(' ');
    return palavras.charAt(0).toUpperCase() + palavras.slice(1);
  }

  var TIPOS = [
    { tipo: 'loja', chaves: ['loja', 'produto', 'venda', 'vender', 'ecommerce', 'e-commerce', 'catálogo', 'catalogo', 'preço', 'preco'] },
    { tipo: 'tarefas', chaves: ['tarefa', 'lista', 'organizar', 'afazeres', 'todo', 'quadro', 'kanban'] },
    { tipo: 'treino', chaves: ['treino', 'academia', 'exercício', 'exercicio', 'aluno', 'fitness', 'musculação'] },
    { tipo: 'agenda', chaves: ['agenda', 'agendar', 'horário', 'horario', 'reserva', 'marcar', 'consulta'] },
    { tipo: 'portfolio', chaves: ['portfólio', 'portfolio', 'currículo', 'curriculo', 'apresentação', 'apresentacao', 'site pessoal'] },
    { tipo: 'painel', chaves: ['painel', 'dashboard', 'gráfico', 'grafico', 'relatório', 'relatorio', 'métricas', 'metricas'] }
  ];

  function detectarTipo(descricao) {
    var texto = String(descricao || '').toLowerCase();
    var melhor = 'generico', pontos = 0;
    TIPOS.forEach(function (t) {
      var p = t.chaves.filter(function (c) { return texto.indexOf(c) >= 0; }).length;
      if (p > pontos) { pontos = p; melhor = t.tipo; }
    });
    return melhor;
  }

  var CSS_BASE = [
    '*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:#070714;color:#eef}',
    'header{padding:28px 20px;background:linear-gradient(120deg,#1b0533,#001a33);border-bottom:2px solid #00e5ff}',
    'h1{margin:0 0 8px;font-size:30px}main{max-width:900px;margin:0 auto;padding:20px}',
    '.cartao{background:#101024;border:1px solid #7b2ff7;border-radius:14px;padding:16px;margin:12px 0}',
    'button{background:#7b2ff7;color:#fff;border:0;border-radius:10px;padding:10px 16px;cursor:pointer;font-weight:700}',
    'button:hover{background:#00a8cc}input,select,textarea{width:100%;padding:10px;border-radius:10px;border:1px solid #444;background:#0b0b1e;color:#eef;margin:6px 0}',
    '.grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}',
    '.preco{color:#00e5ff;font-size:22px;font-weight:800}.feito{text-decoration:line-through;opacity:.55}'
  ].join('\n');

  function corpoPorTipo(tipo, titulo, descricao) {
    var intro = '<header><h1>' + escapar(titulo) + '</h1><p>' + escapar(descricao) + '</p></header>';
    if (tipo === 'loja') return intro + '<main><div class="grade" id="produtos"></div>' +
      '<section class="cartao"><h2>Carrinho</h2><ul id="carrinho"></ul><p class="preco" id="total">R$ 0,00</p></section></main>';
    if (tipo === 'tarefas') return intro + '<main><section class="cartao"><input id="nova" placeholder="Nova tarefa">' +
      '<button id="adicionar">Adicionar</button><ul id="lista"></ul></section></main>';
    if (tipo === 'treino') return intro + '<main><section class="cartao"><h2>Treino de hoje</h2><ul id="exercicios"></ul>' +
      '<button id="concluir">Marcar treino feito</button><p id="status"></p></section></main>';
    if (tipo === 'agenda') return intro + '<main><section class="cartao"><label>Nome<input id="nome"></label>' +
      '<label>Horário<select id="horario"><option>09:00</option><option>10:00</option><option>14:00</option><option>16:00</option></select></label>' +
      '<button id="agendar">Agendar</button><ul id="marcados"></ul></section></main>';
    if (tipo === 'portfolio') return intro + '<main><section class="cartao"><h2>Sobre</h2><p>Edite este texto com a sua história.</p></section>' +
      '<section class="cartao"><h2>Trabalhos</h2><div class="grade" id="trabalhos"></div></section></main>';
    if (tipo === 'painel') return intro + '<main><section class="cartao"><h2>Resumo</h2><div class="grade" id="numeros"></div></section>' +
      '<section class="cartao"><h2>Últimos registros</h2><ul id="registros"></ul></section></main>';
    return intro + '<main><section class="cartao"><h2>Comece aqui</h2><p>Descreva melhor o que quer e gere de novo, ou edite o código.</p>' +
      '<button id="acao">Clique para testar</button><p id="saida"></p></section></main>';
  }

  function jsPorTipo(tipo) {
    var comum = "'use strict';\nfunction el(id){return document.getElementById(id)}\n";
    if (tipo === 'loja') return comum +
      "var produtos=[{nome:'Produto 1',preco:49.9},{nome:'Produto 2',preco:89.9},{nome:'Produto 3',preco:129.9}];\n" +
      "var carrinho=[];function moeda(v){return 'R$ '+v.toFixed(2).replace('.',',')}\n" +
      "produtos.forEach(function(p,i){var d=document.createElement('div');d.className='cartao';" +
      "d.innerHTML='<h3>'+p.nome+'</h3><p class=preco>'+moeda(p.preco)+'</p>';" +
      "var b=document.createElement('button');b.textContent='Adicionar';b.onclick=function(){carrinho.push(p);mostrar()};d.appendChild(b);el('produtos').appendChild(d)});\n" +
      "function mostrar(){el('carrinho').innerHTML=carrinho.map(function(p){return '<li>'+p.nome+' — '+moeda(p.preco)+'</li>'}).join('');" +
      "el('total').textContent=moeda(carrinho.reduce(function(s,p){return s+p.preco},0))}\n";
    if (tipo === 'tarefas') return comum +
      "var tarefas=JSON.parse(localStorage.getItem('tarefas')||'[]');\n" +
      "function salvar(){localStorage.setItem('tarefas',JSON.stringify(tarefas))}\n" +
      "function mostrar(){el('lista').innerHTML='';tarefas.forEach(function(t,i){var li=document.createElement('li');" +
      "li.textContent=t.texto;if(t.feita)li.className='feito';li.onclick=function(){t.feita=!t.feita;salvar();mostrar()};el('lista').appendChild(li)})}\n" +
      "el('adicionar').onclick=function(){var v=el('nova').value.trim();if(!v)return;tarefas.push({texto:v,feita:false});el('nova').value='';salvar();mostrar()};mostrar();\n";
    if (tipo === 'treino') return comum +
      "var exercicios=['Agachamento 4x12','Supino 4x10','Remada 3x12','Prancha 3x40s'];\n" +
      "el('exercicios').innerHTML=exercicios.map(function(e){return '<li>'+e+'</li>'}).join('');\n" +
      "el('concluir').onclick=function(){el('status').textContent='Treino registrado. Bom trabalho!'};\n";
    if (tipo === 'agenda') return comum +
      "el('agendar').onclick=function(){var nome=el('nome').value.trim();if(!nome){alert('Escreva o nome');return}" +
      "var li=document.createElement('li');li.textContent=nome+' às '+el('horario').value;el('marcados').appendChild(li);el('nome').value=''};\n";
    if (tipo === 'portfolio') return comum +
      "['Projeto A','Projeto B','Projeto C'].forEach(function(n){var d=document.createElement('div');d.className='cartao';" +
      "d.innerHTML='<h3>'+n+'</h3><p>Descrição curta do trabalho.</p>';el('trabalhos').appendChild(d)});\n";
    if (tipo === 'painel') return comum +
      "var numeros=[['Hoje',128],['Semana',764],['Mês',3120]];\n" +
      "numeros.forEach(function(n){var d=document.createElement('div');d.className='cartao';" +
      "d.innerHTML='<p>'+n[0]+'</p><p class=preco>'+n[1]+'</p>';el('numeros').appendChild(d)});\n" +
      "el('registros').innerHTML='<li>Registro de exemplo — ligue nos seus dados reais.</li>';\n";
    return comum + "var cliques=0;el('acao').onclick=function(){cliques++;el('saida').textContent='Funcionando! Cliques: '+cliques};\n";
  }

  // Gera o projeto inteiro a partir da descrição. Função pura.
  function gerarProjeto(descricao) {
    var texto = String(descricao || '').trim();
    if (!texto) throw new Error('descreva o app antes de gerar');
    var tipo = detectarTipo(texto);
    var titulo = tituloDe(texto);
    var html = '<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>' + escapar(titulo) + '</title>\n' +
      '<link rel="stylesheet" href="style.css">\n</head>\n<body>\n' + corpoPorTipo(tipo, titulo, texto) +
      '\n<script src="app.js"><\/script>\n</body>\n</html>\n';
    return {
      nome: slug(titulo), titulo: titulo, tipo: tipo, descricao: texto, versao: 1,
      arquivos: { 'index.html': html, 'style.css': CSS_BASE + '\n', 'app.js': jsPorTipo(tipo) }
    };
  }

  // Junta os 3 arquivos num HTML só, para a prévia em iframe srcdoc.
  function montarPrevia(projeto) {
    var a = projeto.arquivos;
    return a['index.html']
      .replace('<link rel="stylesheet" href="style.css">', '<style>\n' + a['style.css'] + '\n</style>')
      .replace('<script src="app.js"><\/script>', '<script>\n' + a['app.js'] + '\n<\/script>');
  }

  function exportarJSON(projeto) { return JSON.stringify(projeto, null, 2); }

  function importarJSON(texto) {
    var projeto = JSON.parse(texto);
    if (!projeto || typeof projeto !== 'object' || !projeto.arquivos ||
        typeof projeto.arquivos['index.html'] !== 'string') {
      throw new Error('JSON de projeto inválido: falta arquivos["index.html"]');
    }
    ['style.css', 'app.js'].forEach(function (nome) {
      if (typeof projeto.arquivos[nome] !== 'string') projeto.arquivos[nome] = '';
    });
    projeto.nome = slug(projeto.nome || projeto.titulo || 'meu-app');
    projeto.tipo = projeto.tipo || 'importado';
    return projeto;
  }

  /* ---------- ZIP próprio (store, sem compressão, com CRC32) ---------- */
  var tabelaCRC = null;
  function crc32(bytes) {
    if (!tabelaCRC) {
      tabelaCRC = [];
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        tabelaCRC[n] = c >>> 0;
      }
    }
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) crc = tabelaCRC[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  function criarZip(arquivos) {
    var codificador = new TextEncoder();
    var partes = [], central = [], deslocamento = 0;
    Object.keys(arquivos).forEach(function (nome) {
      var nomeBytes = codificador.encode(nome);
      var dados = typeof arquivos[nome] === 'string' ? codificador.encode(arquivos[nome]) : arquivos[nome];
      var crc = crc32(dados);
      var local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true);
      local.setUint16(8, 0, true); // método store
      local.setUint32(14, crc, true);
      local.setUint32(18, dados.length, true); local.setUint32(22, dados.length, true);
      local.setUint16(26, nomeBytes.length, true);
      partes.push(new Uint8Array(local.buffer), nomeBytes, dados);

      var meio = new DataView(new ArrayBuffer(46));
      meio.setUint32(0, 0x02014b50, true); meio.setUint16(4, 20, true); meio.setUint16(6, 20, true);
      meio.setUint32(16, crc, true);
      meio.setUint32(20, dados.length, true); meio.setUint32(24, dados.length, true);
      meio.setUint16(28, nomeBytes.length, true);
      meio.setUint32(42, deslocamento, true);
      central.push(new Uint8Array(meio.buffer), nomeBytes);
      deslocamento += 30 + nomeBytes.length + dados.length;
    });
    var tamanhoCentral = central.reduce(function (s, p) { return s + p.length; }, 0);
    var fim = new DataView(new ArrayBuffer(22));
    fim.setUint32(0, 0x06054b50, true);
    var qtd = Object.keys(arquivos).length;
    fim.setUint16(8, qtd, true); fim.setUint16(10, qtd, true);
    fim.setUint32(12, tamanhoCentral, true); fim.setUint32(16, deslocamento, true);
    var tudo = partes.concat(central, [new Uint8Array(fim.buffer)]);
    var total = tudo.reduce(function (s, p) { return s + p.length; }, 0);
    var saida = new Uint8Array(total), pos = 0;
    tudo.forEach(function (p) { saida.set(p, pos); pos += p.length; });
    return saida;
  }

  var api = {
    gerarProjeto: gerarProjeto, detectarTipo: detectarTipo, montarPrevia: montarPrevia,
    exportarJSON: exportarJSON, importarJSON: importarJSON, criarZip: criarZip, crc32: crc32, slug: slug
  };
  global.ForjaPromptApp = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
