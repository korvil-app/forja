#!/usr/bin/env python3
"""FORJA empacotar baixar-pacote: versao Python da funcao, PC/servidor."""
import json,datetime
def executar(entrada=""):
 return {"ok":True,"dona":"FORJA","categoria":"empacotar","funcao":"baixar-pacote","resultado":"baixar-pacote: "+str(entrada),"quando":datetime.datetime.now().isoformat()}
if __name__=="__main__": print(json.dumps(executar("teste"),ensure_ascii=False))
