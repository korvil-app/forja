#!/usr/bin/env python3
"""FORJA construir gerar-instalador: versao Python da funcao, PC/servidor."""
import json,datetime
def executar(entrada=""):
 return {"ok":True,"dona":"FORJA","categoria":"construir","funcao":"gerar-instalador","resultado":"gerar-instalador: "+str(entrada),"quando":datetime.datetime.now().isoformat()}
if __name__=="__main__": print(json.dumps(executar("teste"),ensure_ascii=False))
