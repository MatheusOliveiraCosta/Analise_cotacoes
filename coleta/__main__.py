"""python -m coleta PASTA [cripto moedas b3 fundos]

Atualiza só as partes pedidas (todas, se nenhuma for). Uma parte que falha mantém o arquivo
anterior, e o comando termina com erro para a falha aparecer no GitHub Actions.
"""
import json
import sys
import traceback
from datetime import datetime, timezone
from pathlib import Path

from . import b3, cripto, fundos, moedas
from .comum import gravar

PARTES = {"cripto": cripto, "moedas": moedas, "b3": b3, "fundos": fundos}


def main(pasta, *pedidas):
    saida = Path(pasta)
    arquivo = saida / "meta.json"
    meta = json.loads(arquivo.read_text()) if arquivo.exists() else {}
    falhas = []
    for nome in pedidas or PARTES:
        try:
            print(f"{nome}: {PARTES[nome].coletar(saida)}", flush=True)
            meta[nome] = datetime.now(timezone.utc).isoformat(timespec="seconds")
        except Exception:  # noqa: BLE001
            traceback.print_exc()
            falhas.append(nome)
    gravar(arquivo, meta)
    return f"Falharam: {', '.join(falhas)}" if falhas else 0


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))
