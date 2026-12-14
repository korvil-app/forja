"""Aprendizado do Forja — foco: geração e criação de coisas novas."""
import json, os

ARQUIVO = os.path.join(os.path.dirname(__file__), "..", "memoria", "memoria.json")

def aprender(registro):
    """Salva o que funcionou para repetir melhor depois."""
    dados = json.load(open(ARQUIVO, encoding="utf-8"))
    dados["memoria"].append(registro)
    json.dump(dados, open(ARQUIVO, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return len(dados["memoria"])
