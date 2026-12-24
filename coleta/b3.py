"""Fundos negociados na bolsa: FIIs, ETFs, Fiagros e infraestrutura."""
import shutil

import pandas as pd
import yfinance as yf

from .comum import arred, baixar, gravar, nome_curto, pct, resumir

LISTA = "https://brapi.dev/api/quote/list"
TIPOS = {"fii": "FII", "etf": "ETF", "fi-agro": "OUTRO", "fi-infra": "OUTRO", "fip": "OUTRO", "fidc": "OUTRO"}
LOTE = 60


def _baixar_lote(lote, paralelo):
    df = yf.download([f"{t}.SA" for t in lote], period="7mo", group_by="ticker", auto_adjust=True,
                     threads=paralelo, progress=False)
    if df is None or df.empty:
        return {}
    achados = {}
    for t in lote:
        if f"{t}.SA" in df.columns.get_level_values(0):
            d = df[f"{t}.SA"][["Close", "Volume"]].dropna(subset=["Close"])
            if len(d) > 5:
                achados[t] = d
    return achados


def historicos(tickers):
    """Fechamentos diários de 6 meses, do Yahoo Finance: {ticker: DataFrame[Close, Volume]}."""
    saida = {}
    for i in range(0, len(tickers), LOTE):
        saida |= _baixar_lote(tickers[i:i + LOTE], paralelo=True)
    # Em paralelo, um ou outro falha por disputa no cache do yfinance: repete esses, um por vez.
    if faltam := [t for t in tickers if t not in saida]:
        saida |= _baixar_lote(faltam, paralelo=False)
    return saida


def montar(lista, hist):
    itens = []
    for x in lista:
        t, h = x["stock"], hist.get(x["stock"])
        if not x.get("close") or x.get("subType") not in TIPOS:
            continue
        item = {"i": t, "n": nome_curto(x["name"] or t), "k": TIPOS[x["subType"]], "p": x["close"],
                "d": arred(x.get("change"), 4), "m": None, "t": round(x["close"] * (x.get("volume") or 0)) or None, "g": []}
        if h is not None:
            mes = h[h.index >= h.index[-1] - pd.DateOffset(days=30)]["Close"]
            item["m"] = pct(x["close"], float(mes.iloc[0]))
            item["g"] = resumir(mes.tolist())
        itens.append(item)
    return sorted(itens, key=lambda i: -(i["t"] or 0))


def coletar(saida):
    lista = baixar(LISTA, type="fund", limit=2000).json()["stocks"]
    if len(lista) < 400:
        raise RuntimeError(f"A lista da bolsa veio só com {len(lista)} fundos.")
    hist = historicos([x["stock"] for x in lista])
    if len(hist) < len(lista) * 0.6:
        raise RuntimeError(f"Histórico de só {len(hist)} de {len(lista)} fundos.")
    itens = montar(lista, hist)
    gravar(saida / "b3.json", itens)
    shutil.rmtree(saida / "b3", ignore_errors=True)
    for t, h in hist.items():
        gravar(saida / "b3" / f"{t}.json", [[d.date().isoformat(), arred(c), int(v) if v == v else 0]
                                            for d, c, v in h.itertuples()])
    return f"{len(itens)} fundos, {len(hist)} com histórico"
