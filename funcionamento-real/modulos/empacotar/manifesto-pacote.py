#!/usr/bin/env python3
"""FORJA empacotar manifesto-pacote: versao Python da funcao, PC/servidor."""
import json,datetime
def executar(entrada=""):
 return {"ok":True,"dona":"FORJA","categoria":"empacotar","funcao":"manifesto-pacote","resultado":"manifesto-pacote: "+str(entrada),"quando":datetime.datetime.now().isoformat()}
if __name__=="__main__": print(json.dumps(executar("teste"),ensure_ascii=False))
