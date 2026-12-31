#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
FORJA — máquina geradora do KORVIL no computador do dono.
Interface gráfica + integração Git + mapeamento de rotas + lógica de execução.
Original no PC manda; sincronizar envia cada pasta para o repositório certo.
Sem apagar nada nos repositórios: só adiciona/atualiza e commita.
"""
import json, os, subprocess, sys, threading
from pathlib import Path

try:
    import tkinter as tk
    from tkinter import ttk, messagebox, filedialog
except Exception:
    tk = None

IAS = [
    ("K-A.I", "kai"), ("K-B.D", "kbd"), ("K-O.R", "kor"),
    ("SISTEMA K", "sistemak"), ("K-TP", "ktp"),
    ("K-AFORTUNADO", "kafortunado"), ("K-ALMA", "kalma"),
    ("S.O.K.", "sok"), ("Alfa", "alfa"), ("Ômega", "omega"),
    ("Forja", "forja"), ("K.L", "kloja"), ("K-OMFOME", "komfome"),
    ("K-ONVERSA", "konversa"), ("K-EDITOR", "keditor"),
    ("K-LONE", "klone"),
]
BASE_FILES = [
    "app.py", "main.py", "prompts.yaml", "config.json", "config.yaml",
    "schemas.py", "requirements.txt", "logger.py", "entrada.py",
    "interpretacao.py", "memoria.py", "aprendizado.py", "pratica.py",
    "inteligencia.py", "interacao.py", "execucao.py", "avaliacao.py",
    "evolucao.py", "seguranca.py", "testes.py", "estado.json",
    "fluxo.json", "historico.json", "index.html", "manifest.json", "sw.js",
]
ROOT = Path.home() / "KORVIL"
CONFIG = ROOT / "rotas.json"

def rotas_padrao():
    return {repo: {"nome": nome, "pasta": repo,
                   "github": f"https://github.com/korvil-app/{repo}.git"}
            for nome, repo in IAS}

def garantir_estrutura(log=print):
    ROOT.mkdir(parents=True, exist_ok=True)
    if not CONFIG.exists():
        CONFIG.write_text(json.dumps(rotas_padrao(), ensure_ascii=False, indent=2), encoding="utf-8")
    for nome, repo in IAS:
        pasta = ROOT / repo
        for sub in ("logotipo", "sistema", "dados", "backup"):
            (pasta / sub).mkdir(parents=True, exist_ok=True)
        for arq in BASE_FILES:
            alvo = pasta / arq
            if not alvo.exists():
                alvo.write_text(f"# {nome} — {arq}\n# Loop: receber, interpretar, memorizar, aprender, praticar, decidir, executar, avaliar, evoluir.\n", encoding="utf-8")
    for extra in ("cerebro", "comum"):
        (ROOT / extra).mkdir(exist_ok=True)
    log(f"Estrutura pronta em {ROOT}")

def git(pasta, *args):
    return subprocess.run(["git", "-C", str(pasta), *args],
                          text=True, capture_output=True)

def sincronizar_um(repo, info, log=print):
    pasta = ROOT / info["pasta"]
    if not (pasta / ".git").exists():
        log(f"[{repo}] ligando ao GitHub…")
        git(pasta, "init")
        git(pasta, "branch", "-M", "main")
        git(pasta, "remote", "add", "origin", info["github"])
        git(pasta, "fetch", "origin", "main")
        # Traz o que já existe no repo sem apagar o original local.
        git(pasta, "checkout", "-B", "main")
        git(pasta, "reset", "--soft", "origin/main")
    git(pasta, "add", "-A")
    status = git(pasta, "status", "--porcelain").stdout.strip()
    if not status:
        log(f"[{repo}] nada mudou.")
        return True
    git(pasta, "commit", "-m", "Atualizar pela FORJA")
    push = git(pasta, "push", "-u", "origin", "main")
    ok = push.returncode == 0
    log(f"[{repo}] {'sincronizado ✅' if ok else 'erro: ' + (push.stderr or push.stdout)[-300:]}")
    return ok

def sincronizar_todos(log=print):
    garantir_estrutura(log)
    rotas = json.loads(CONFIG.read_text(encoding="utf-8"))
    for repo, info in rotas.items():  # fila, um por um
        sincronizar_um(repo, info, log)
    log("Sincronização terminada.")

class App:
    def __init__(self):
        self.win = tk.Tk()
        self.win.title("FORJA — KORVIL Original")
        self.win.geometry("860x560")
        self.win.configure(bg="#070312")
        tk.Label(self.win, text="🔥 FORJA", fg="#b78cff", bg="#070312",
                 font=("Segoe UI", 22, "bold")).pack(pady=12)
        tk.Label(self.win, text="Original no computador manda. Sincronizar envia cada pasta ao repositório certo.",
                 fg="#f2efff", bg="#070312").pack()
        lista = tk.Listbox(self.win, bg="#14082e", fg="#f2efff", height=14)
        lista.pack(fill="both", expand=True, padx=16, pady=12)
        for nome, repo in IAS:
            lista.insert("end", f"{nome}  →  pasta {repo}/  →  github.com/korvil-app/{repo}")
        botoes = tk.Frame(self.win, bg="#070312"); botoes.pack(pady=6)
        tk.Button(botoes, text="Criar estrutura", command=lambda: self.rodar(garantir_estrutura)).pack(side="left", padx=6)
        tk.Button(botoes, text="Abrir pasta KORVIL", command=self.abrir).pack(side="left", padx=6)
        tk.Button(botoes, text="📲 Sincronizar tudo", command=lambda: self.rodar(sincronizar_todos)).pack(side="left", padx=6)
        self.logbox = tk.Text(self.win, height=8, bg="#0d0520", fg="#9fe8ff")
        self.logbox.pack(fill="x", padx=16, pady=10)
    def log(self, msg):
        self.win.after(0, lambda: (self.logbox.insert("end", str(msg) + "\n"), self.logbox.see("end")))
    def rodar(self, func):
        threading.Thread(target=lambda: func(self.log), daemon=True).start()
    def abrir(self):
        garantir_estrutura(self.log)
        if sys.platform.startswith("win"): os.startfile(ROOT)
        elif sys.platform == "darwin": subprocess.run(["open", ROOT])
        else: subprocess.run(["xdg-open", ROOT])
    def run(self): self.win.mainloop()

if __name__ == "__main__":
    if "--sync" in sys.argv:
        sincronizar_todos()
    elif "--estrutura" in sys.argv:
        garantir_estrutura()
    elif tk:
        App().run()
    else:
        garantir_estrutura()
        print("Sem interface gráfica aqui. Use: python korvil-original.py --sync")
