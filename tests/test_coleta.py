from datetime import date

import pandas as pd
import pytest

from coleta import b3, cripto, fundos, moedas
from coleta.comum import arred, nome_curto, resumir


@pytest.mark.parametrize("registro, curto", [
    ("MAXI RENDA FUNDO DE INVESTIMENTO IMOBILIÁRIO - FII - RESPONSABILIDADE LIMITADA", "Maxi Renda FII"),
    ("ISHARES IBOVESPA CLASSE DE ÍNDICE - RESPONSABILIDADE LIMITADA", "iShares Ibovespa"),
    ("ITAÚ PRIVILÈGE RENDA FIXA REFERENCIADO DI FIF DA CIC", "Itaú Privilège Renda Fixa Referenciado DI"),
    ("ICATU VANGUARDA CRÉDITO IMOBILIÁRIO FUNDO DE INVESTIMENTO IMOBILIÁRIO", "Icatu Vanguarda Crédito Imobiliário"),
    ("BRADESCO FI FINANCEIRO CIC EM AÇÕES", "Bradesco Ações"),
])
def test_nome_curto(registro, curto):
    assert nome_curto(registro) == curto


def test_arredonda_por_algarismos_e_descarta_nan():
    assert arred(48492.123456, 7) == 48492.12
    assert arred(0.00000387123) == 0.00000387123
    assert arred(float("nan")) is None


def test_minigrafico_guarda_as_pontas():
    r = resumir(range(1, 169))
    assert len(r) == 24 and r[0] == 1 and r[-1] == 168


def _moeda(id_, simbolo, preco, valor, nome=None):
    return {"id": id_, "symbol": simbolo, "name": nome or id_, "current_price": preco, "market_cap": valor,
            "price_change_percentage_24h_in_currency": 1.0, "price_change_percentage_30d_in_currency": 2.0,
            "sparkline_in_7d": {"price": [1, 2, 3]}}


def test_cripto_so_fica_ao_vivo_se_o_preco_confere():
    doge = _moeda("dogecoin", "doge", 0.05, 900)
    outra = _moeda("outro-m", "m", 0.49, 500)  # mesmo símbolo, outra moeda
    copia = _moeda("binance-peg-dogecoin", "doge", 0.05, 100, "Binance-Peg Dogecoin")
    itens = cripto.montar([outra, doge, copia], [doge], {"DOGEUSDT": 0.0501, "MUSDT": 3.2})
    assert [i["i"] for i in itens] == ["dogecoin", "outro-m"]
    assert itens[0]["b"] == "DOGEUSDT" and itens[0]["k"] == 1
    assert "b" not in itens[1] and "k" not in itens[1]


def test_moeda_vira_preco_em_reais():
    taxas = [{"date": d, "base": "BRL", "quote": q, "rate": r} for d, q, r in [
        ("2026-12-22", "USD", 0.2), ("2026-12-23", "USD", 0.16), ("2026-12-23", "BTC", 0.000002), ("2026-11-01", "VES", 9)]]
    itens = moedas.montar(taxas, {"USD": "currency", "BTC": "crypto", "VES": "currency"}, date(2026, 12, 24))
    assert [(i["i"], i["n"], i["p"], i["d"]) for i in itens] == [("USD", "Dólar americano", 6.25, 25.0)]


def test_fundo_da_bolsa():
    h = pd.DataFrame({"Close": [8.0, 9.0], "Volume": [1, 1]}, index=pd.to_datetime(["2026-12-01", "2026-12-23"]))
    lista = [{"stock": "MXRF11", "name": "MAXI RENDA FII", "close": 8.8, "change": 2.09, "volume": 100, "subType": "fii"},
             {"stock": "XXXX11", "name": "X", "close": 0, "subType": "fii"}]
    [i] = b3.montar(lista, {"MXRF11": h})
    assert (i["k"], i["m"], i["t"]) == ("FII", 10.0, 880)


def _informe(cnpj, sub, cotas, pl=1000):
    dias = pd.date_range(end="2026-12-22", periods=len(cotas))
    return pd.DataFrame({"cnpj": cnpj, "sub": sub, "dia": dias, "cota": cotas, "pl": pl, "cotistas": 10})


def test_fundo_cvm_calcula_retornos_e_desconfia_de_saltos():
    normal = _informe("1" * 14, "", [100 * 1.0005 ** i for i in range(380)])
    desdobrou = _informe("2" * 14, "", [100.0] * 200 + [1.0] * 180)
    ate = pd.Timestamp("2026-12-22")
    linhas, series = fundos.resumo(pd.concat([normal, desdobrou]), {"1" * 14: ("ALFA", "Ações"), "2" * 14: ("BETA RENDA FIXA", "")}, ate)
    alfa, beta = sorted(linhas)
    assert alfa[2] == "AC" and alfa[6] == 0.05
    assert alfa[8] == pytest.approx((1.0005 ** 364 - 1) * 100, abs=0.01)
    assert beta[2] == "RF" and beta[8] is None
    assert "2" * 14 not in series and len(series["1" * 14]) == 53


def test_fundo_com_subclasses_usa_a_maior():
    df = pd.concat([_informe("3" * 14, "A", [1.0] * 5, pl=10), _informe("3" * 14, "B", [2.0] * 5, pl=99)])
    assert set(fundos.uma_linha_por_fundo(df)["cota"]) == {2.0}


def test_repete_so_os_que_falharam(monkeypatch):
    chamadas = []

    def falso(lote, paralelo):
        chamadas.append((list(lote), paralelo))
        return {t: "ok" for t in lote if t != "MXRF11" or not paralelo}

    monkeypatch.setattr(b3, "_baixar_lote", falso)
    assert set(b3.historicos(["BOVA11", "MXRF11"])) == {"BOVA11", "MXRF11"}
    assert chamadas[-1] == (["MXRF11"], False)
