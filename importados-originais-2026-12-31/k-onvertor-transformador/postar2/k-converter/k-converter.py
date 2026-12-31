#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
K-CONVERTER (versao PC) - conversor + transformador de peso KORVIL
Forja + K-B.D. Somente biblioteca padrao do Python 3. Sem internet.

O que faz de verdade:
- Junta varias pastas/arquivos pesados num ZIP sem perder nada
  (nome, subpastas, pastas vazias, data e codigo originais),
  conferidos por SHA-256 num manifesto dentro do pacote.
- Modo compativel: ZIP comum (deflate nivel 9). Qualquer lugar
  le, descreve e extrai direto com tudo original.
- Modo leve maximo: LZMA extremo + arquivo repetido igual guardado
  1 vez so. Extrai aqui e restaura todos os caminhos originais.
- Ajusta o peso para anexar: divide em partes do tamanho que voce
  mandar (.zip.001, .zip.002...). Juntando as partes, volta o ZIP
  exato, byte por byte. Nenhum programa deixa qualquer arquivo
  virar qualquer peso sem perder nada; compactar o maximo sem
  perda + partes do peso escolhido e o jeito real.
- Le e descreve um ZIP ou as partes sem extrair.
- Extrai dentro da pasta mae escolhida, conferindo SHA-256.

Uso:
  python k-converter.py compactar PASTA1 ARQUIVO2 -o pacote.zip
  python k-converter.py compactar PASTA -o pacote.zip --modo leve --parte-mb 10
  python k-converter.py ler pacote.zip
  python k-converter.py ler pacote.zip.001 pacote.zip.002
  python k-converter.py extrair pacote.zip -d destino
  python k-converter.py extrair pacote.zip.001 pacote.zip.002 -d destino
  python k-converter.py juntar pacote.zip.001 pacote.zip.002 -o pacote.zip
  python k-converter.py            (menu simples)
"""
import argparse
import hashlib
import json
import os
import shutil
import sys
import tempfile
import time
import zipfile
from pathlib import Path

MANIFEST = "K-CONVERTER-MANIFESTO.json"
BLOB_DIR = ".k-converter/blobs"
CHUNK = 1024 * 1024


def fmt(n):
    n = float(n)
    for unit in ("B", "KB", "MB", "GB", "TB"):
        if n < 1024 or unit == "TB":
            return f"{n:.0f} {unit}" if unit == "B" else f"{n:.2f} {unit}"
        n /= 1024


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(CHUNK), b""):
            h.update(block)
    return h.hexdigest()


def collect(inputs, mother):
    """Retorna (arquivos, pastas_vazias). arquivos: lista de (caminho_real, caminho_no_zip)."""
    files, empty_dirs = [], []
    for raw in inputs:
        p = Path(raw)
        if not p.exists():
            raise SystemExit(f"Nao existe: {raw}")
        if p.is_file():
            files.append((p, f"{mother}/{p.name}"))
        else:
            base = p.parent
            for root, dirs, names in os.walk(p):
                rel_root = Path(root).relative_to(base)
                if not dirs and not names:
                    empty_dirs.append(f"{mother}/{rel_root.as_posix()}")
                for name in names:
                    real = Path(root) / name
                    files.append((real, f"{mother}/{(rel_root / name).as_posix()}"))
    return files, empty_dirs


def compactar(inputs, output, mode="compativel", part_mb=0, mother="K-CONVERTER-PACOTE"):
    files, empty_dirs = collect(inputs, mother)
    if not files and not empty_dirs:
        raise SystemExit("Nada para compactar.")
    entries, seen = [], {}
    total = 0
    for real, arc in files:
        digest = sha256_file(real)
        size = real.stat().st_size
        total += size
        entries.append({
            "caminho": arc, "tamanho": size, "sha256": digest,
            "modificado": int(real.stat().st_mtime),
        })
        seen.setdefault(digest, (real, arc))
    manifest = {
        "programa": "K-CONVERTER", "versao": 1, "modo": mode,
        "pasta_mae": mother, "criado_em": int(time.time()),
        "total_original": total, "arquivos": entries,
        "pastas_vazias": empty_dirs,
        "repetidos_economizados": len(entries) - len(seen) if mode == "leve" else 0,
    }
    out = Path(output)

    def build(build_mode, dest):
        manifest["modo"] = build_mode
        manifest["repetidos_economizados"] = (
            len(entries) - len(seen) if build_mode == "leve" else 0)
        if build_mode == "leve":
            compression, kwargs = zipfile.ZIP_LZMA, {"compresslevel": 9}
            try:
                import lzma
                kwargs = {"compresslevel": lzma.PRESET_EXTREME | 9}
            except Exception:
                pass
        else:
            compression, kwargs = zipfile.ZIP_DEFLATED, {"compresslevel": 9}
        with zipfile.ZipFile(dest, "w", compression, **kwargs) as z:
            for d in empty_dirs:
                z.writestr(d.rstrip("/") + "/", b"")
            if build_mode == "leve":
                for digest, (real, _arc) in seen.items():
                    z.write(real, f"{mother}/{BLOB_DIR}/{digest}")
            else:
                for real, arc in files:
                    z.write(real, arc)
            z.writestr(f"{mother}/{MANIFEST}",
                       json.dumps(manifest, ensure_ascii=False, indent=1))

    if mode == "leve":
        # Leve maximo de verdade: monta os dois jeitos e fica com o menor.
        tmp = out.with_suffix(out.suffix + ".tmp-compativel")
        build("leve", out)
        build("compativel", tmp)
        if tmp.stat().st_size < out.stat().st_size:
            print("O jeito compativel ficou menor desta vez; fiquei com ele.")
            tmp.replace(out)
            mode = "compativel"
        else:
            tmp.unlink()
    else:
        build("compativel", out)
    zip_size = out.stat().st_size
    pct = (100 - zip_size * 100 / total) if total else 0
    print(f"Original : {fmt(total)} em {len(entries)} arquivo(s)")
    print(f"Compactado: {fmt(zip_size)} ({pct:.1f}% menor) modo {mode}")
    if mode == "leve":
        print(f"Repetidos guardados 1 vez: {manifest['repetidos_economizados']}")
    parts = []
    if part_mb and part_mb > 0:
        limit = int(part_mb * 1024 * 1024)
        idx = 1
        with open(out, "rb") as src:
            while True:
                block = src.read(limit)
                if not block:
                    break
                part = Path(f"{out}.{idx:03d}")
                part.write_bytes(block)
                parts.append(part)
                print(f"  parte {part.name}: {fmt(len(block))}")
                idx += 1
        print(f"{len(parts)} parte(s) prontas para anexar. "
              f"O ZIP inteiro continua em {out.name}.")
    else:
        print(f"Pronto: {out}")
    return out, parts


def join_parts(parts, output):
    parts = sorted(parts, key=lambda p: str(p))
    with open(output, "wb") as dst:
        for part in parts:
            with open(part, "rb") as src:
                shutil.copyfileobj(src, dst, CHUNK)
    print(f"Juntado: {output} ({fmt(Path(output).stat().st_size)})")
    return Path(output)


def open_package(paths):
    """Aceita 1 ZIP ou varias partes. Retorna (ZipFile, arquivo_temporario_ou_None)."""
    paths = [Path(p) for p in paths]
    if len(paths) == 1 and zipfile.is_zipfile(paths[0]):
        return zipfile.ZipFile(paths[0]), None
    tmp = tempfile.NamedTemporaryFile(suffix=".zip", delete=False)
    tmp.close()
    join_parts(paths, tmp.name)
    if not zipfile.is_zipfile(tmp.name):
        os.unlink(tmp.name)
        raise SystemExit("As partes juntas nao formam um ZIP valido. "
                         "Confira se mandou todas as partes, na ordem.")
    return zipfile.ZipFile(tmp.name), tmp.name


def read_manifest(z):
    for name in z.namelist():
        if name.endswith("/" + MANIFEST) or name == MANIFEST:
            return json.loads(z.read(name).decode("utf-8"))
    return None


def ler(paths):
    z, tmp = open_package(paths)
    try:
        manifest = read_manifest(z)
        infos = z.infolist()
        total = sum(i.file_size for i in infos)
        print(f"Itens dentro do ZIP: {len(infos)} | peso ao extrair: {fmt(total)}")
        if manifest:
            print(f"Pacote K-CONVERTER modo {manifest['modo']} | pasta mae: "
                  f"{manifest['pasta_mae']} | original: "
                  f"{fmt(manifest['total_original'])} em "
                  f"{len(manifest['arquivos'])} arquivo(s)")
            for e in manifest["arquivos"]:
                print(f"  {e['caminho']}  ({fmt(e['tamanho'])})  sha256 {e['sha256'][:12]}...")
            for d in manifest.get("pastas_vazias", []):
                print(f"  {d}/  (pasta vazia)")
        else:
            for i in infos:
                print(f"  {i.filename}  ({fmt(i.file_size)})")
        return manifest
    finally:
        z.close()
        if tmp:
            os.unlink(tmp)


def safe_target(dest, arc):
    target = (dest / arc).resolve()
    if not str(target).startswith(str(dest.resolve())):
        raise SystemExit(f"Caminho perigoso no ZIP, recusado: {arc}")
    return target


def extrair(paths, dest_dir):
    dest = Path(dest_dir)
    dest.mkdir(parents=True, exist_ok=True)
    z, tmp = open_package(paths)
    ok = bad = 0
    try:
        manifest = read_manifest(z)
        if manifest and manifest["modo"] == "leve":
            mother = manifest["pasta_mae"]
            for d in manifest.get("pastas_vazias", []):
                safe_target(dest, d).mkdir(parents=True, exist_ok=True)
            for e in manifest["arquivos"]:
                target = safe_target(dest, e["caminho"])
                target.parent.mkdir(parents=True, exist_ok=True)
                blob = f"{mother}/{BLOB_DIR}/{e['sha256']}"
                with z.open(blob) as src, open(target, "wb") as dst:
                    shutil.copyfileobj(src, dst, CHUNK)
                if e.get("modificado"):
                    os.utime(target, (e["modificado"], e["modificado"]))
                if sha256_file(target) == e["sha256"]:
                    ok += 1
                else:
                    bad += 1
                    print(f"  ERRO de conferencia: {e['caminho']}")
        else:
            checks = {}
            if manifest:
                checks = {e["caminho"]: e for e in manifest["arquivos"]}
            for info in z.infolist():
                if info.filename.endswith("/" + MANIFEST):
                    continue
                target = safe_target(dest, info.filename)
                if info.is_dir():
                    target.mkdir(parents=True, exist_ok=True)
                    continue
                target.parent.mkdir(parents=True, exist_ok=True)
                with z.open(info) as src, open(target, "wb") as dst:
                    shutil.copyfileobj(src, dst, CHUNK)
                e = checks.get(info.filename)
                if e:
                    if e.get("modificado"):
                        os.utime(target, (e["modificado"], e["modificado"]))
                    if sha256_file(target) == e["sha256"]:
                        ok += 1
                    else:
                        bad += 1
                        print(f"  ERRO de conferencia: {info.filename}")
                else:
                    ok += 1
        print(f"Extraido em {dest}: {ok} arquivo(s) conferidos OK, {bad} com erro.")
        if bad:
            raise SystemExit(1)
    finally:
        z.close()
        if tmp:
            os.unlink(tmp)


def menu():
    print("K-CONVERTER - menu simples")
    print("1 compactar | 2 ler | 3 extrair | 4 juntar partes")
    choice = input("Escolha: ").strip()
    if choice == "1":
        inputs = input("Pastas/arquivos separados por ; : ").split(";")
        out = input("ZIP de saida [pacote.zip]: ").strip() or "pacote.zip"
        mode = input("Modo compativel ou leve [compativel]: ").strip() or "compativel"
        part = float(input("Partes de quantos MB (0 = unico) [0]: ").strip() or 0)
        compactar([i.strip() for i in inputs if i.strip()], out, mode, part)
    elif choice in ("2", "3", "4"):
        paths = [p.strip() for p in input("ZIP ou partes separados por ; : ").split(";") if p.strip()]
        if choice == "2":
            ler(paths)
        elif choice == "3":
            extrair(paths, input("Extrair em qual pasta: ").strip() or ".")
        else:
            join_parts(paths, input("ZIP juntado [pacote.zip]: ").strip() or "pacote.zip")
    else:
        print("Opcao nao reconhecida.")


def main(argv=None):
    ap = argparse.ArgumentParser(prog="k-converter", description="K-CONVERTER KORVIL")
    sub = ap.add_subparsers(dest="cmd")
    c = sub.add_parser("compactar")
    c.add_argument("inputs", nargs="+")
    c.add_argument("-o", "--output", default="pacote.zip")
    c.add_argument("--modo", choices=["compativel", "leve"], default="compativel")
    c.add_argument("--parte-mb", type=float, default=0)
    c.add_argument("--mae", default="K-CONVERTER-PACOTE")
    l = sub.add_parser("ler")
    l.add_argument("paths", nargs="+")
    e = sub.add_parser("extrair")
    e.add_argument("paths", nargs="+")
    e.add_argument("-d", "--destino", default=".")
    j = sub.add_parser("juntar")
    j.add_argument("paths", nargs="+")
    j.add_argument("-o", "--output", default="pacote.zip")
    args = ap.parse_args(argv)
    if not args.cmd:
        menu()
    elif args.cmd == "compactar":
        compactar(args.inputs, args.output, args.modo, args.parte_mb, args.mae)
    elif args.cmd == "ler":
        ler(args.paths)
    elif args.cmd == "extrair":
        extrair(args.paths, args.destino)
    elif args.cmd == "juntar":
        join_parts(args.paths, args.output)


if __name__ == "__main__":
    main()
