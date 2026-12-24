"""Moedas de países e metais, em reais, pelas taxas de bancos centrais (Frankfurter)."""
from collections import defaultdict
from datetime import date, timedelta

from babel import Locale

from .comum import arred, baixar, gravar, pct, resumir

API = "https://api.frankfurter.dev/v2"
PRIMEIRAS = ["USD", "EUR", "GBP", "ARS", "JPY", "CNY", "CHF", "CAD", "AUD", "XAU", "XAG", "CLP", "UYU", "PYG", "MXN",
             "COP", "PEN", "BOB", "NZD", "KRW", "INR", "ZAR", "TRY", "RUB"]
METAIS = {"XAU": "Ouro (onça)", "XAG": "Prata (onça)", "XPT": "Platina (onça)", "XPD": "Paládio (onça)"}
# As que a AwesomeAPI atualiza durante o dia; o site busca essas a cada minuto.
AO_VIVO = set("""USD CAD EUR GBP ARS JPY CHF AUD CNY ILS SGD AED DKK HKD MXN NOK NZD PLN SAR SEK THB TRY TWD ZAR CLP PYG
UYU COP PEN BOB RUB INR XAU XAG RSD KRW CRC RON EGP KES PHP HUF CZK""".split())


def montar(taxas, tipos, hoje):
    """taxas: linhas com quantas unidades de cada moeda valem 1 real, dia a dia."""
    series = defaultdict(dict)
    for t in taxas:
        if t["rate"] > 0:
            series[t["quote"]][t["date"]] = 1 / t["rate"]
    nomes = Locale("pt", "BR").currencies
    limite = (hoje - timedelta(days=7)).isoformat()
    itens = []
    for cod, dias in series.items():
        nome = METAIS.get(cod) or (nomes.get(cod) if tipos.get(cod) == "currency" else None)
        datas = sorted(dias)
        if not nome or cod == "BRL" or datas[-1] < limite:  # sem nome ou parada no tempo
            continue
        v = [dias[d] for d in datas]
        item = {"i": cod, "n": nome[0].upper() + nome[1:], "p": arred(v[-1]), "d": pct(v[-1], v[-2]) if len(v) > 1 else None,
                "m": pct(v[-1], v[0]) if len(v) > 15 else None, "g": resumir(v)}
        if cod in AO_VIVO:
            item["v"] = 1
        itens.append(item)
    posicao = {c: i for i, c in enumerate(PRIMEIRAS)}
    return sorted(itens, key=lambda x: (posicao.get(x["i"], 999), x["n"]))


def coletar(saida):
    hoje = date.today()
    tipos = {c["iso_code"]: c["type"] for c in baixar(f"{API}/currencies").json()}
    taxas = baixar(f"{API}/rates", base="BRL", **{"from": (hoje - timedelta(days=30)).isoformat()}).json()
    itens = montar(taxas, tipos, hoje)
    if len(itens) < 100:
        raise RuntimeError(f"Vieram só {len(itens)} moedas (tipos: {set(tipos.values())}).")
    gravar(saida / "moedas.json", itens)
    return f"{len(itens)} moedas, {sum('v' in i for i in itens)} atualizadas durante o dia"
