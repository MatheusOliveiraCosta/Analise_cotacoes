import json

import pytest
from fastapi.testclient import TestClient

from api import app
from exportar import exportar
from indicadores import ATIVOS
from tests.conftest import historico

cliente = TestClient(app)


def test_lista_os_ativos_com_o_ultimo_dia_fechado(carregado):
    ativos = {a["ticker"]: a for a in cliente.get("/api/ativos").json()}
    assert set(ativos) == set(ATIVOS)
    assert ativos["BTC-USD"]["data"] == "2026-12-22"
    assert ativos["MXRF11.SA"]["data"] == "2026-12-23"


def test_serie_e_erros(carregado):
    d = cliente.get("/api/ativos/BTC-USD/serie?intervalo=3M").json()
    assert d["serie"][0]["t"].startswith("2026-09-22") and d["serie"][-1]["t"].startswith("2026-12-22")
    assert cliente.get("/api/ativos/BTC-USD/serie?intervalo=9M").status_code == 400
    assert cliente.get("/api/ativos/XXXX/serie").status_code == 404


def test_arquivos_do_site_iguais_a_api(carregado, tmp_path):
    exportar(tmp_path / "dados")

    def arquivo(nome):
        return json.loads((tmp_path / "dados" / f"{nome}.json").read_text(encoding="utf-8"))

    assert arquivo("ativos")["ativos"] == cliente.get("/api/ativos").json()
    for t in ATIVOS:
        assert arquivo(t)["analise"] == cliente.get(f"/api/ativos/{t}/analise").json()
        for p, serie in arquivo(t)["series"].items():
            assert serie == cliente.get(f"/api/ativos/{t}/serie?intervalo={p}").json()["serie"]


def test_ativo_com_poucos_dados_para_a_atualizacao():
    from etl_pipeline import transformar_dados
    with pytest.raises(ValueError, match="mínimo"):
        transformar_dados(historico("BTC-USD").tail(10), "BTC-USD")
