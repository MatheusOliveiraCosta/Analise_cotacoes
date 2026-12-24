"""Gera os arquivos JSON que o site publicado lê (frontend/public/dados).

Usa as próprias funções da API, então os números são os mesmos de /api. Com os arquivos
prontos, o site publicado não precisa de servidor nem de banco no ar.
"""
import json
import shutil
from datetime import datetime, timezone
from pathlib import Path

from api import analise_ativo, listar, serie
from indicadores import ATIVOS, PERIODOS

DESTINO = Path(__file__).parent / "frontend" / "public" / "dados"


def _gravar(caminho, dados):
    # allow_nan=False: NaN geraria um JSON que o navegador não consegue ler
    texto = json.dumps(dados, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    caminho.write_text(texto + "\n", encoding="utf-8")


def exportar(destino=DESTINO, agora=None):
    ativos = listar()
    if {a["ticker"] for a in ativos} != set(ATIVOS):
        raise RuntimeError("Faltam ativos no banco; os arquivos do site não foram trocados.")

    novo = destino.with_name(destino.name + ".novo")
    shutil.rmtree(novo, ignore_errors=True)
    novo.mkdir(parents=True)
    for a in ativos:
        t = a["ticker"]
        _gravar(novo / f"{t}.json", {
            "series": {p: serie(t, p)["serie"] for p in PERIODOS},
            "analise": analise_ativo(t),
        })
    momento = (agora or datetime.now(timezone.utc)).isoformat(timespec="seconds")
    _gravar(novo / "ativos.json", {"atualizado_em": momento, "ativos": ativos})
    shutil.rmtree(destino, ignore_errors=True)
    novo.rename(destino)


if __name__ == "__main__":
    exportar()
    print(f"Arquivos do site gerados em {DESTINO}")
