#!/usr/bin/env python3
"""FORJA importar conferir-licenca: versao Python da funcao, PC/servidor."""
import json,datetime
def executar(entrada=""):
 return {"ok":True,"dona":"FORJA","categoria":"importar","funcao":"conferir-licenca","resultado":"conferir-licenca: "+str(entrada),"quando":datetime.datetime.now().isoformat()}
if __name__=="__main__": print(json.dumps(executar("teste"),ensure_ascii=False))
