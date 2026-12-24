"""Criptomoedas e memecoins: lista do CoinGecko, casada com os pares ao vivo da Binance."""
import os
import time

from .comum import arred, baixar, gravar, resumir

COINGECKO = "https://api.coingecko.com/api/v3/coins/markets"
BINANCE = "https://data-api.binance.vision/api/v3/ticker/price"
PAGINAS = 4          # 250 por página: as 1.000 maiores
PAGINAS_MEME = 2     # e as 500 maiores memecoins
DIFERENCA_MAXIMA = 0.05
COPIAS = ("binance-peg", "bridged", "wrapped", "wormhole")  # a mesma moeda em outra rede


def pagina(n, **filtro):
    # A chave gratuita (Demo) é opcional; sem ela o limite por minuto é menor.
    if chave := os.getenv("COINGECKO_API_KEY"):
        filtro["x_cg_demo_api_key"] = chave
    dados = baixar(COINGECKO, vs_currency="usd", order="market_cap_desc", per_page=250, page=n,
                   sparkline="true", price_change_percentage="24h,30d", **filtro).json()
    time.sleep(6)
    return dados


def par_da_binance(moeda, precos):
    """Símbolos se repetem entre moedas diferentes; o preço parecido confirma que é a mesma."""
    par = f"{moeda['symbol'].upper()}USDT"
    preco, nosso = precos.get(par), moeda["current_price"]
    if preco and nosso and abs(preco / nosso - 1) <= DIFERENCA_MAXIMA:
        return par
    return None


def montar(moedas, memes, precos):
    ids_meme = {m["id"] for m in memes}
    itens, usados = [], set()
    unicas = {m["id"]: m for m in [*moedas, *memes]}.values()
    for m in sorted(unicas, key=lambda m: -(m["market_cap"] or 0)):
        if not m["current_price"] or any(p in m["name"].lower() for p in COPIAS):
            continue
        par = par_da_binance(m, precos)
        if par in usados:  # fica com a de maior valor de mercado
            par = None
        usados.add(par)
        item = {
            "i": m["id"], "c": m["symbol"].upper(), "n": m["name"],
            "p": arred(m["current_price"], 8),
            "d": arred(m.get("price_change_percentage_24h_in_currency"), 4),
            "m": arred(m.get("price_change_percentage_30d_in_currency"), 4),
            "t": m["market_cap"] or None,
            "g": resumir((m.get("sparkline_in_7d") or {}).get("price") or []),
        }
        if par:
            item["b"] = par
        if m["id"] in ids_meme:
            item["k"] = 1
        itens.append(item)
    return itens


def coletar(saida):
    moedas = [m for n in range(1, PAGINAS + 1) for m in pagina(n)]
    memes = [m for n in range(1, PAGINAS_MEME + 1) for m in pagina(n, category="meme-token")]
    precos = {x["symbol"]: float(x["price"]) for x in baixar(BINANCE).json()}
    itens = montar(moedas, memes, precos)
    if len(itens) < 800:
        raise RuntimeError(f"Vieram só {len(itens)} criptomoedas.")
    gravar(saida / "cripto.json", itens)
    return f"{len(itens)} moedas, {sum('b' in i for i in itens)} ao vivo, {sum('k' in i for i in itens)} memecoins"
