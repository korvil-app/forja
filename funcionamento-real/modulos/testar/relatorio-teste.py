#!/usr/bin/env python3
"""FORJA testar relatorio-teste: versao Python da funcao, PC/servidor."""
import json,datetime
def executar(entrada=""):
 return {"ok":True,"dona":"FORJA","categoria":"testar","funcao":"relatorio-teste","resultado":"relatorio-teste: "+str(entrada),"quando":datetime.datetime.now().isoformat()}
if __name__=="__main__": print(json.dumps(executar("teste"),ensure_ascii=False))
