"""Busca as cotações, calcula os indicadores, gera as explicações e salva no banco."""
import pandas as pd
import yfinance as yf
from dotenv import load_dotenv

from db import criar_tabelas, salvar_resultado
from explicacoes import explicar
from indicadores import ATIVOS, calcular, so_dias_fechados

load_dotenv()

COLUNAS = {
    "Date": "data",
    "Open": "preco_abertura",
    "High": "preco_maximo",
    "Low": "preco_minimo",
    "Close": "preco_fechamento",
    "Volume": "volume",
}
MINIMO_DE_DIAS = 60  # a média de 50 dias precisa de folga


def extrair_dados(ticker):
    print(f"Buscando {ticker}...")
    df = yf.Ticker(ticker).history(period="1y")
    if df.empty:
        raise ValueError(f"Sem dados para '{ticker}'. Confira o código no Yahoo Finance.")
    return df


def transformar_dados(df, ticker, agora=None):
    df = df.rename_axis("Date").reset_index()[list(COLUNAS)].rename(columns=COLUNAS)
    # A data do pregão é a do fuso do próprio mercado: tira o fuso sem converter a hora.
    df["data"] = df["data"].dt.tz_localize(None).dt.normalize()
    df["ativo"] = ticker
    df = so_dias_fechados(df.dropna(), ATIVOS[ticker]["classe"], agora).copy()
    if len(df) < MINIMO_DE_DIAS:
        raise ValueError(f"{ticker}: vieram só {len(df)} dias fechados (mínimo {MINIMO_DE_DIAS}).")

    df["media_movel_7d"] = df["preco_fechamento"].rolling(window=7).mean()
    precos = [c for c in df.columns if c.startswith("preco_")] + ["media_movel_7d"]
    df[precos] = df[precos].round(4)
    return df


def gerar_analise():
    # Se um ativo falhar, nada é salvo: melhor o dado de ontem completo do que o de hoje pela metade.
    cotacoes = pd.concat(
        [transformar_dados(extrair_dados(t), t) for t in ATIVOS], ignore_index=True)
    metricas = [calcular(g, t) for t, g in cotacoes.groupby("ativo")]
    detalhes = explicar(metricas)

    variacoes = {m["ticker"]: m["var_pct"] for m in metricas}
    resumo = "\n".join(f"{t}: {d['resumo']}" for t, d in detalhes.items())
    criar_tabelas()
    salvar_resultado(cotacoes, resumo, variacoes, detalhes)
    return {"resumo": resumo, "variacoes": variacoes}


if __name__ == "__main__":
    print("\n" + gerar_analise()["resumo"])
