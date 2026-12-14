# FORJA — Programa do computador (local, principal) v3.0.0

## Instalar / usar no PC
1. Baixe o ZIP do repositório (botão "Baixar / instalar no computador" na página) ou o pacote `forja-programa-local.zip`.
2. Extraia e entre na pasta `programa/`.
3. Tenha o Node.js 18+ instalado. Rode: `node servidor.mjs` (ou `npm start`).
4. Abra http://localhost:4173 — formato largo de computador, com painéis.
5. Sem Node: abra `index.html` direto no navegador (publicar/pedidos funcionam pelo GitHub, com token).

## 3 modos conectados
- **Computador (este, principal/local):** Publicar faz commit direto nos repos via GitHub API (token só no aparelho) e atualiza link direto + app celular.
- **App celular:** https://korvil-app.github.io/forja/ — botão "Instalar app" (sem 3 pontinhos).
- **Link direto:** mesmo link, sem instalar.
- Publicar pelo celular/link **não** muda o local direto: grava pedido em `pedidos.json`; aqui aparece **Sim/Não** para aplicar no local.
- **Histórico de versões:** botão nos 3 modos, lendo `historico.json`.

## Token/API
Campos grandes na página, mostrar/ocultar, salvos só no aparelho (localStorage). Nunca coloque token/chave em arquivo do repositório. `.env.example` mostra só os nomes.

```text
K-O.D · K-FORJA construir K-LONE recriar K-OMEGA concluir K-ALFA guardar-fonte
```
