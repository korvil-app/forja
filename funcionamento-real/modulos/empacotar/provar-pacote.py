#!/usr/bin/env python3
"""FORJA empacotar provar-pacote: versao Python da funcao, PC/servidor."""
import json,datetime
def executar(entrada=""):
 return {"ok":True,"dona":"FORJA","categoria":"empacotar","funcao":"provar-pacote","resultado":"provar-pacote: "+str(entrada),"quando":datetime.datetime.now().isoformat()}
if __name__=="__main__": print(json.dumps(executar("teste"),ensure_ascii=False))
