"""Todos os fundos de investimento do país, pelos arquivos abertos da CVM."""
import io
import shutil
import zipfile
from collections import defaultdict
from datetime import date

import pandas as pd

from .comum import arred, baixar, gravar, nome_curto

BASE = "https://dados.cvm.gov.br/dados/FI"
MESES = 13           # 12 meses cheios e o atual
SALTO_SUSPEITO = 0.5  # cota que muda 50% entre duas semanas costuma ser desdobramento, não ganho

GANHO_SUSPEITO = 300  # % em 12 meses


def _csv(zip_bytes, nome, **opcoes):
    with zipfile.ZipFile(io.BytesIO(zip_bytes)) as z:
        alvo = next(n for n in z.namelist() if n.startswith(nome))
        with z.open(alvo) as f:
            return pd.read_csv(f, sep=";", encoding="latin-1", low_memory=False, **opcoes)


def meses(hoje, n=MESES):
    fim = pd.Period(hoje, "M")
    return [(fim - i).strftime("%Y%m") for i in range(n - 1, -1, -1)]


def informe(mes):
    colunas = {"CNPJ_FUNDO_CLASSE", "CNPJ_FUNDO", "ID_SUBCLASSE", "DT_COMPTC", "VL_QUOTA", "VL_PATRIM_LIQ", "NR_COTST"}
    df = _csv(baixar(f"{BASE}/DOC/INF_DIARIO/DADOS/inf_diario_fi_{mes}.zip").content, "inf_diario",
              usecols=lambda c: c in colunas)
    df = df.rename(columns={"CNPJ_FUNDO": "cnpj", "CNPJ_FUNDO_CLASSE": "cnpj", "ID_SUBCLASSE": "sub", "DT_COMPTC": "dia",
                            "VL_QUOTA": "cota", "VL_PATRIM_LIQ": "pl", "NR_COTST": "cotistas"})
    if "sub" not in df:
        df["sub"] = ""
    df["sub"] = df["sub"].fillna("").astype(str)
    df["cnpj"] = df["cnpj"].astype(str).str.replace(r"\D", "", regex=True).str.zfill(14)
    df["dia"] = pd.to_datetime(df["dia"])
    return df[df["cota"] > 0]


def cadastro():
    """{cnpj: (nome, classificação)} de fundos e classes."""
    pacote = baixar(f"{BASE}/CAD/DADOS/registro_fundo_classe.zip").content
    nomes = {}
    for arquivo, cnpj in (("registro_fundo", "CNPJ_Fundo"), ("registro_classe", "CNPJ_Classe")):
        df = _csv(pacote, arquivo + ".csv", dtype=str).fillna("")
        for linha in df.to_dict("records"):
            c = "".join(filter(str.isdigit, linha[cnpj])).zfill(14)
            antigo = nomes.get(c, ("", ""))
            nomes[c] = (linha["Denominacao_Social"] or antigo[0], linha.get("Classificacao") or antigo[1])
    return nomes


CLASSES = {"renda fixa": "RF", "ações": "AC", "multimercado": "MM", "cambial": "CB"}


def classe_de(texto, nome):
    alvo = f"{texto} {nome}".lower()
    for chave, sigla in CLASSES.items():
        if chave in alvo:
            return sigla
    return "OU"


def uma_linha_por_fundo(df):
    """Fundos com subclasses têm várias cotas: fica a do fundo inteiro ou, sem ela, a de maior patrimônio."""
    ultimo = df.sort_values("dia").groupby(["cnpj", "sub"], as_index=False).last()
    ultimo["inteira"] = ultimo["sub"] == ""
    escolha = ultimo.sort_values(["inteira", "pl"]).groupby("cnpj").tail(1)
    return df.merge(escolha[["cnpj", "sub"]], on=["cnpj", "sub"])


def resumo(df, nomes, ate):
    """Listas curtas por fundo, na ordem: cnpj, nome, classe, patrimônio, cotistas, cota, dia, 30 dias, 12 meses."""
    dias = sorted(d for d in df["dia"].unique() if d <= ate)
    tabela = df.pivot_table(index="dia", columns="cnpj", values="cota", aggfunc="last").loc[dias]
    # Semanal, sempre terminando no dia mais recente
    marcos = [ate - pd.Timedelta(weeks=n) for n in range(52, -1, -1)]
    semanal = tabela.ffill(limit=6).reindex(marcos, method="ffill")
    recentes = tabela.tail(8)
    atual = df.sort_values("dia").groupby("cnpj").last()
    atual = atual[(atual["dia"] >= ate - pd.Timedelta(days=12)) & (atual["pl"] > 0) & (atual["cotistas"] > 0)]

    linhas, series = [], {}
    for cnpj, a in atual.sort_values(["cotistas", "pl"], ascending=False).iterrows():
        nome, classificacao = nomes.get(cnpj, ("", ""))
        if not nome:
            continue
        s = semanal[cnpj]
        saltos = s.pct_change(fill_method=None).abs()
        limpa = lambda n: not (saltos.tail(n) > SALTO_SUSPEITO).any()  # noqa: E731
        ultimas = recentes[cnpj].dropna()
        ret = lambda x: None if pd.isna(x) or x <= 0 else round((a["cota"] / x - 1) * 100, 2)  # noqa: E731
        dia = ret(ultimas.iloc[-2]) if len(ultimas) > 1 else None
        mes_atras = tabela[cnpj].loc[:ate - pd.Timedelta(days=30)].dropna().tail(1)
        mes = ret(mes_atras.iloc[0]) if len(mes_atras) and limpa(5) else None
        ano = ret(s.iloc[0]) if limpa(52) else None
        linhas.append([cnpj, nome_curto(nome), classe_de(classificacao, nome), round(a["pl"]), int(a["cotistas"]),
                       arred(a["cota"], 8), dia if dia is None or abs(dia) < 50 else None, mes,
                       ano if ano is None or ano < GANHO_SUSPEITO else None])
        if limpa(52):
            series[cnpj] = [arred(v, 7) for v in s]
    return linhas, series


def coletar(saida, hoje=None):
    partes = []
    for mes in meses(hoje or date.today()):
        try:
            partes.append(informe(mes))
        except Exception:  # noqa: BLE001 - no começo do mês o arquivo atual ainda não existe
            if mes != meses(hoje or date.today())[-1]:
                raise
    df = uma_linha_por_fundo(pd.concat(partes, ignore_index=True))
    # O último dia vem incompleto (os fundos enviam aos poucos): usa o mais recente com 80% deles.
    por_dia = df.groupby("dia")["cnpj"].nunique().sort_index()
    ate = por_dia[por_dia >= por_dia.tail(30).median() * 0.8].index[-1]
    linhas, series = resumo(df[df["dia"] <= ate], cadastro(), ate)
    if len(linhas) < 10_000:
        raise RuntimeError(f"Vieram só {len(linhas)} fundos.")

    gravar(saida / "fundos.json", {"dia": ate.date().isoformat(), "fundos": linhas})
    shutil.rmtree(saida / "fundos", ignore_errors=True)
    grupos = defaultdict(dict)
    for cnpj, s in series.items():
        grupos[cnpj[6:8]][cnpj] = s  # cem arquivos pequenos em vez de um enorme
    for g, dados in grupos.items():
        gravar(saida / "fundos" / f"{g}.json", dados)
    return f"{len(linhas)} fundos até {ate.date()}, {len(series)} com histórico de 12 meses"
