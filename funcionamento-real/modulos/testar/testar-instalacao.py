#!/usr/bin/env python3
"""FORJA testar testar-instalacao: versao Python da funcao, PC/servidor."""
import json,datetime
def executar(entrada=""):
 return {"ok":True,"dona":"FORJA","categoria":"testar","funcao":"testar-instalacao","resultado":"testar-instalacao: "+str(entrada),"quando":datetime.datetime.now().isoformat()}
if __name__=="__main__": print(json.dumps(executar("teste"),ensure_ascii=False))
