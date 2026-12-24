"""Moedas de países e metais, em reais (AwesomeAPI)."""
import time

from .comum import arred, baixar, gravar, pct, resumir

API = "https://economia.awesomeapi.com.br/json"
NOMES = {
    "USD": "Dólar americano", "EUR": "Euro", "GBP": "Libra esterlina", "ARS": "Peso argentino", "JPY": "Iene japonês",
    "CNY": "Yuan chinês", "CHF": "Franco suíço", "CAD": "Dólar canadense", "AUD": "Dólar australiano",
    "NZD": "Dólar neozelandês", "CLP": "Peso chileno", "UYU": "Peso uruguaio", "PYG": "Guarani paraguaio",
    "COP": "Peso colombiano", "PEN": "Sol peruano", "BOB": "Boliviano", "MXN": "Peso mexicano",
    "CRC": "Colón costa-riquenho", "SEK": "Coroa sueca", "NOK": "Coroa norueguesa", "DKK": "Coroa dinamarquesa",
    "PLN": "Zlóti polonês", "CZK": "Coroa tcheca", "HUF": "Florim húngaro", "RON": "Leu romeno", "RSD": "Dinar sérvio",
    "TRY": "Lira turca", "RUB": "Rublo russo", "ILS": "Novo shekel israelense", "SAR": "Rial saudita",
    "AED": "Dirham dos Emirados", "EGP": "Libra egípcia", "ZAR": "Rand sul-africano", "KES": "Xelim queniano",
    "INR": "Rúpia indiana", "SGD": "Dólar de Singapura", "HKD": "Dólar de Hong Kong", "TWD": "Dólar taiwanês",
    "KRW": "Won sul-coreano", "THB": "Baht tailandês", "PHP": "Peso filipino",
    "XAU": "Ouro (onça)", "XAG": "Prata (onça)",
}


def montar(ultimas, historicos):
    itens = []
    for cod, nome in NOMES.items():
        u, h = ultimas.get(f"{cod}BRL"), historicos.get(cod) or []
        if not u:
            continue
        preco = float(u["bid"])
        serie = [float(x["bid"]) for x in reversed(h)]  # a API devolve do mais novo para o mais antigo
        itens.append({"i": cod, "n": nome, "p": preco, "d": arred(float(u["pctChange"]), 4),
                      "m": pct(preco, serie[0]) if len(serie) > 15 else None, "g": resumir(serie)})
    return itens


def coletar(saida):
    ultimas = baixar(f"{API}/last/{','.join(c + '-BRL' for c in NOMES)}").json()
    historicos = {}
    for cod in NOMES:
        # daily traz dias úteis: 22 deles dão cerca de 30 dias corridos
        historicos[cod] = baixar(f"{API}/daily/{cod}-BRL/22").json()
        time.sleep(1)
    itens = montar(ultimas, historicos)
    if len(itens) < 30:
        raise RuntimeError(f"Vieram só {len(itens)} moedas.")
    gravar(saida / "moedas.json", itens)
    return f"{len(itens)} moedas"
