"""Cálculos sobre as cotações diárias. Funções puras: não acessam internet nem banco."""
from datetime import datetime, time, timezone
from zoneinfo import ZoneInfo

import pandas as pd

ATIVOS = {
    "BTC-USD": {"nome": "Bitcoin", "classe": "CRYPTO", "moeda": "USD"},
    "ETH-USD": {"nome": "Ethereum", "classe": "CRYPTO", "moeda": "USD"},
    "SOL-USD": {"nome": "Solana", "classe": "CRYPTO", "moeda": "USD"},
    "MXRF11.SA": {"nome": "Maxi Renda FII", "classe": "FII", "moeda": "BRL"},
    "HGLG11.SA": {"nome": "CSHG Logística", "classe": "FII", "moeda": "BRL"},
    "KNIP11.SA": {"nome": "Kinea Rendimentos", "classe": "FII", "moeda": "BRL"},
}

# Períodos do gráfico em tempo de calendário. Contar linhas daria errado: a B3 tem cerca
# de 21 pregões por mês, mas cripto negocia todos os dias.
PERIODOS = {
    "1M": pd.DateOffset(days=30),
    "3M": pd.DateOffset(months=3),
    "6M": pd.DateOffset(months=6),
}

FECHAMENTO_B3 = time(18, 30)  # com folga para o leilão e o after-market


def so_dias_fechados(df, classe, agora=None):
    """Remove o dia que ainda está em andamento.

    Cripto fecha à meia-noite UTC; a B3, no fim da tarde de Brasília.
    """
    agora = agora or datetime.now(timezone.utc)
    if classe == "CRYPTO":
        hoje, hoje_fechou = agora.astimezone(timezone.utc).date(), False
    else:
        local = agora.astimezone(ZoneInfo("America/Sao_Paulo"))
        hoje, hoje_fechou = local.date(), local.time() >= FECHAMENTO_B3
    dias = df["data"].dt.date
    return df[(dias <= hoje) if hoje_fechou else (dias < hoje)]


def recortar_periodo(grupo, intervalo):
    """Linhas do período pedido, contadas a partir da última cotação do ativo."""
    g = grupo.sort_values("data")
    return g[g["data"] >= g["data"].iloc[-1] - PERIODOS[intervalo]]


def _f(x, casas=2):
    """Converte para float arredondado; NaN vira None (JSON não aceita NaN)."""
    return None if pd.isna(x) else round(float(x), casas)


def _rsi(close, n=14):
    d = close.diff()
    alta = d.clip(lower=0).ewm(alpha=1 / n, adjust=False).mean()
    queda = (-d.clip(upper=0)).ewm(alpha=1 / n, adjust=False).mean()
    return 100 - 100 / (1 + alta / queda)


def _sinal(preco, ma20, rsi):
    if rsi is None or ma20 is None:
        return "NEUTRO"
    if rsi >= 60 and preco > ma20:
        return "ALTA"
    if rsi <= 40 and preco < ma20:
        return "QUEDA"
    return "NEUTRO"


def calcular(grupo, ticker):
    g = grupo.sort_values("data")
    c, v = g["preco_fechamento"], g["volume"]
    preco, anterior = float(c.iloc[-1]), float(c.iloc[-2])
    ma20 = _f(c.rolling(20).mean().iloc[-1])
    rsi = _f(_rsi(c).iloc[-1], 1)
    desvio = v.tail(20).std()
    vol_z = _f((v.iloc[-1] - v.tail(20).mean()) / desvio) if desvio else 0.0
    return {
        "ticker": ticker,
        **ATIVOS.get(ticker, {"nome": ticker, "classe": "OUTRO", "moeda": "USD"}),
        "data": g["data"].iloc[-1].date().isoformat(),
        "preco": round(preco, 4),
        "var_abs": round(preco - anterior, 4),
        "var_pct": round((preco / anterior - 1) * 100, 2),
        "minima": _f(g["preco_minimo"].iloc[-1], 4),
        "maxima": _f(g["preco_maximo"].iloc[-1], 4),
        "ma20": ma20,
        "ma50": _f(c.rolling(50).mean().iloc[-1]),
        "rsi": rsi,
        "vol_z": vol_z,
        "sinal": _sinal(preco, ma20, rsi),
    }
