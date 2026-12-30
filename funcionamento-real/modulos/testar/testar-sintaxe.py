#!/usr/bin/env python3
"""FORJA testar testar-sintaxe: versao Python da funcao, PC/servidor."""
import json,datetime
def executar(entrada=""):
 return {"ok":True,"dona":"FORJA","categoria":"testar","funcao":"testar-sintaxe","resultado":"testar-sintaxe: "+str(entrada),"quando":datetime.datetime.now().isoformat()}
if __name__=="__main__": print(json.dumps(executar("teste"),ensure_ascii=False))
