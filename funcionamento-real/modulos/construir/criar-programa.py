#!/usr/bin/env python3
"""FORJA construir criar-programa: versao Python da funcao, PC/servidor."""
import json,datetime
def executar(entrada=""):
 return {"ok":True,"dona":"FORJA","categoria":"construir","funcao":"criar-programa","resultado":"criar-programa: "+str(entrada),"quando":datetime.datetime.now().isoformat()}
if __name__=="__main__": print(json.dumps(executar("teste"),ensure_ascii=False))
