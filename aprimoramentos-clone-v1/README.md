# Forja — Descreva e gere seu app (aprimoramentos-clone-v1)

Pacote local de staging, versão 1. Nada aqui foi postado em repositório.

## De onde veio
Ideia ancorada no **Bolt** (descrever a ideia e ver um app funcionando, com código editável e prévia), conferida nas páginas oficiais registradas em `fontes.json`. Tudo recriado com código nosso: nenhum código fechado, logo ou texto literal copiado.

## O que faz
- Você **descreve** o app e o gerador local (modelos + palavras-chave) monta um projeto **HTML/CSS/JS** de verdade: loja com carrinho, lista de tarefas que salva no navegador, treino, agenda, portfólio, painel ou genérico.
- **Prévia ao vivo** em iframe, atualizada ao gerar e ao editar.
- **Editar o código gerado** nas abas `index.html`, `style.css` e `app.js`.
- **Exportar/importar o projeto em JSON** e **baixar ZIP** (escritor ZIP próprio, método store com CRC32, sem biblioteca).

## Regra do dono
Construção de app/site mora só aqui, na Forja. Este pacote não tem fala nem imagem de câmera: isso é da K-ONVERSA e do K-O.R, ligados por eventos `korvil:*` quando combinados.

## Limites honestos
- O gerador é local e por modelos: entende palavras-chave dos tipos acima. Não é um modelo de linguagem e não inventa um app sob medida fora desses modelos — para isso, o caminho é o KAI montar o prompt e um modelo conectado gerar, ou editar o código na mão.
- Não publica sozinho: banco, login, hospedagem e domínio (que a plataforma de origem oferece na nuvem dela) dependem de conta/serviço externo. Aqui o projeto sai em ZIP/JSON pronto para publicar onde a pessoa quiser.
- Os dados de exemplo (produtos, números) são exemplos editáveis, não dados reais.

## Arquivos
- `index.html` — demo dark neon funcionando (já gera um exemplo ao abrir).
- `modulo.js` — gerador, prévia, JSON e ZIP; exportável para teste em Node.
- `fontes.json` — fontes oficiais conferidas.
- `interligacao.json` — as 16 IAs, donas por nicho, eventos e evolução compartilhada.
