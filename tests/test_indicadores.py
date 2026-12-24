from datetime import datetime, timezone

import pandas as pd
import pytest

from indicadores import _rsi, _sinal, calcular, recortar_periodo, so_dias_fechados


def cotacoes(precos, freq="D", fim="2026-12-23"):
    datas = pd.date_range(end=fim, periods=len(precos), freq=freq)
    return pd.DataFrame({"data": datas, "preco_fechamento": precos, "preco_minimo": precos,
                         "preco_maximo": precos, "volume": range(1, len(precos) + 1)})


@pytest.mark.parametrize("freq, minimo, maximo", [("D", 90, 93), ("B", 62, 68)])
def test_3_meses_sao_de_calendario_e_nao_de_linhas(freq, minimo, maximo):
    g = recortar_periodo(cotacoes([1.0] * 300, freq), "3M")
    assert g["data"].iloc[0] >= pd.Timestamp("2026-09-23")
    assert minimo <= len(g) <= maximo


def test_30_dias_de_cripto():
    assert len(recortar_periodo(cotacoes([1.0] * 100), "1M")) == 31  # 30 variações diárias


@pytest.mark.parametrize("classe, hora_utc, ultimo", [
    ("CRYPTO", 23, "2026-12-22"),  # o dia de cripto só fecha à meia-noite UTC
    ("FII", 15, "2026-12-22"),     # 12h em Brasília: pregão aberto
    ("FII", 22, "2026-12-23"),     # 19h em Brasília: pregão fechado
])
def test_dia_em_andamento_fica_de_fora(classe, hora_utc, ultimo):
    agora = datetime(2026, 12, 23, hora_utc, tzinfo=timezone.utc)
    g = so_dias_fechados(cotacoes([1.0] * 5), classe, agora)
    assert str(g["data"].iloc[-1].date()) == ultimo


def test_rsi_nos_extremos():
    subindo, caindo = pd.Series(range(1, 40)), pd.Series(range(40, 1, -1))
    assert _rsi(subindo).iloc[-1] == 100
    assert _rsi(caindo).iloc[-1] == 0


@pytest.mark.parametrize("preco, ma20, rsi, esperado", [
    (110, 100, 65, "ALTA"), (90, 100, 35, "QUEDA"), (110, 100, 50, "NEUTRO"),
    (90, 100, 65, "NEUTRO"), (110, None, 65, "NEUTRO"), (110, 100, None, "NEUTRO"),
])
def test_sinal(preco, ma20, rsi, esperado):
    assert _sinal(preco, ma20, rsi) == esperado


def test_calcular():
    m = calcular(cotacoes([100.0] * 59 + [110.0]), "BTC-USD")
    assert m["preco"] == 110 and m["var_abs"] == 10 and m["var_pct"] == 10
    assert m["ma20"] == 100.5 and m["ma50"] == 100.2
    assert m["data"] == "2026-12-23" and m["nome"] == "Bitcoin"


def test_poucos_dias_viram_none_e_nao_nan():
    m = calcular(cotacoes([100.0, 101.0]), "BTC-USD")
    assert m["ma20"] is None and m["ma50"] is None and m["sinal"] == "NEUTRO"


def test_preco_parado_nao_quebra():
    m = calcular(cotacoes([100.0] * 60), "BTC-USD")
    assert m["var_pct"] == 0 and m["rsi"] is None and m["sinal"] == "NEUTRO"
