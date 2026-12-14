#!/usr/bin/env bash
# Forja em Bash — variacoes = base x estilos
gerarvariacoes() { echo $(( $1 + $2 )); }
echo "Forja: $(gerarvariacoes 2 3)"
