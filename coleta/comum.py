"""Peças usadas por todos os coletores."""
import json
import re
import time
from pathlib import Path

import requests

SESSAO = requests.Session()
SESSAO.headers["User-Agent"] = "CoinView (github.com/MatheusOliveiraCosta/analise_cotacoes)"


def baixar(url, tentativas=4, **params):
    """GET com novas tentativas: 429 e erros 5xx costumam passar em alguns segundos."""
    for n in range(tentativas):
        try:
            r = SESSAO.get(url, params=params, timeout=90)
            if r.status_code < 400:
                return r
            if r.status_code not in (429, 500, 502, 503, 504):
                r.raise_for_status()
            erro = f"HTTP {r.status_code}"
        except (requests.ConnectionError, requests.Timeout) as e:
            erro = str(e)
        if n < tentativas - 1:
            time.sleep(15 * (n + 1))
    raise RuntimeError(f"{url}: {erro}")


def gravar(caminho, dados):
    # allow_nan=False: NaN geraria um JSON que o navegador não consegue ler
    texto = json.dumps(dados, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    caminho = Path(caminho)
    caminho.parent.mkdir(parents=True, exist_ok=True)
    caminho.write_text(texto, encoding="utf-8")


def arred(v, algarismos=6):
    """Arredonda por algarismos significativos: serve tanto para Bitcoin quanto para Pepe."""
    if v is None or v != v or v in (float("inf"), float("-inf")):
        return None
    return float(f"{float(v):.{algarismos}g}")


def pct(atual, anterior):
    if not atual or not anterior or atual != atual or anterior != anterior:
        return None
    return round((atual / anterior - 1) * 100, 2)


def resumir(valores, pontos=24):
    """Reduz uma série para o minigráfico, mantendo o primeiro e o último valor."""
    v = [x for x in valores if x is not None and x == x]
    if len(v) > pontos:
        v = [v[round(i * (len(v) - 1) / (pontos - 1))] for i in range(pontos)]
    return [arred(x, 5) for x in v]


# Termos do registro que se repetem em quase todo fundo. Do mais longo para o mais curto.
_SOBRAS = [
    r"-? ?RESPONSABILIDADE LIMITADA", r"-? ?RESP\.? ?(LIMITADA|LTDA|LIM)\b\.?", r"-? ?\bRL$", r"FDO\.? INV\.? IMOB\w*\.?",
    r"FUNDOS? DE INVESTIMENTOS?( FINANCEIROS?)?( EM COTAS)?( DE FUNDOS? DE INVESTIMENTOS?)?( FINANCEIROS?| IMOBILI[ÁA]RIOS?)?",
    r"(D[AE] )?CLASSES? DE INVESTIMENTOS?( FINANCEIROS?)?( EM COTAS)?", r"(D[AE] )?CLASSES? ([ÚU]NICAS? )?DE (COTAS|[ÍI]NDICE)",
    r"FUNDO DE [ÍI]NDICE", r"FIC DE CLASSES? DE FIF", r"CLASSE [ÚU]NICA", r"FI FINANCEIRO", r"EM COTAS DE", r"IMOBILI[ÁA]RIO(?= *-? *FII)",
    r"(D[AE] )?\bCIC\b", r"\bFIF\b",
]
_MINUSCULAS = {"de", "da", "do", "das", "dos", "e", "em", "a", "o", "no", "na"}
_ESPECIAIS = {"ISHARES": "iShares", "IDIV": "IDIV", "IFIX": "IFIX", "NU": "Nu", "IT": "It", "S&P500®": "S&P500"}
_SIGLAS = {"FII", "FI", "FIC", "FIA", "FIM", "RF", "DI", "CDI", "LP", "CP", "ETF", "BB", "BTG", "XP", "BRL", "USD", "IPCA",
           "IMA", "ESG", "IE", "II", "III", "IV", "V", "VI", "RI", "TRX", "CSHG", "RBR", "JS", "HSI", "BNDES", "FIDC", "FIP",
           "S&P", "S&P500", "BM&FBOVESPA", "IBRX", "PIBB", "UBS", "FAPI", "MSCI", "B3", "BDR", "EUA", "FMP", "FGTS", "PGBL", "VGBL", "SPX", "ARX", "JGP", "BNP"}


def nome_curto(nome):
    """'MAXI RENDA FUNDO DE INVESTIMENTO IMOBILIÁRIO - FII' vira 'Maxi Renda FII'."""
    limpo = re.sub(r"\s+", " ", nome.upper())
    for s in _SOBRAS:
        limpo = re.sub(s, " ", limpo)
    limpo = limpo.replace(" EM AÇÕES", " AÇÕES")
    limpo = re.sub(r"\s+", " ", re.sub(r"\s[-–]+(?=\s|$)|\(\s*\)", " ", limpo)).strip(" -–,")
    while m := re.search(r" (DE|DA|DO|EM|E)$", limpo):  # preposição que sobrou no fim
        limpo = limpo[:m.start()]
    palavras = []
    for i, p in enumerate((limpo or nome).split()):
        if p in _ESPECIAIS:
            palavras.append(_ESPECIAIS[p])
        elif p in _SIGLAS or any(c.isdigit() for c in p):
            palavras.append(p)
        elif i and p.lower() in _MINUSCULAS:
            palavras.append(p.lower())
        else:
            palavras.append(p.capitalize())
    return " ".join(palavras)
