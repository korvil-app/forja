# execucao — forja (v2 frente1, offline principal)

Base de codigo aberto: Pyodide (MPL-2.0). Credito/licenca em `CREDITOS-E-LICENCAS.md`; biblioteca nao copiada.

## Executa offline agora (sem internet, sem API)
executar JavaScript local com captura de console e retorno — sem API.

## O que exige download/internet/modelo
Python no navegador: download do Pyodide (script + runtime WASM, varios MB) na 1a vez, internet; pacotes Python extras baixam a parte. Depois cache. Sem download, so JavaScript local executa; Python nao finge funcionar.

## Testar de verdade
- Terminal nesta pasta: `node teste-offline.mjs` (sai 0 = passou).
- Navegador: servir a pasta (`python3 -m http.server`) e abrir `index.html`; botao offline nao usa internet. Modulo JS nao abre direito por `file://` em todo navegador.

API externa, se um dia entrar, so agrega por cima — o principal e este offline. Nenhuma chave/segredo neste pacote.
