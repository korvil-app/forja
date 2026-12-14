// Forja em Go — variacoes = base x estilos
package main

import "fmt"

func gerarVariacoes(a, b float64) float64 { return a + b }
func main() { fmt.Println("Forja:", gerarVariacoes(2, 3)) }
