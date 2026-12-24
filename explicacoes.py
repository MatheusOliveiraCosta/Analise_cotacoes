"""Explicação de cada ativo em linguagem simples.

Usa a IA (Groq) quando há GROQ_API_KEY. Sem chave, ou se a IA falhar ou responder fora do
formato, usa um texto montado por regras, para o painel nunca ficar sem explicação.
"""
import json
import os

CAMPOS = ("resumo", "drivers", "risco")
MODELO_PADRAO = "openai/gpt-oss-120b"


def montar_prompt(metricas):
    linhas = [
        f"- {m['ticker']} ({m['nome']}): preço {m['preco']} {m['moeda']}, "
        f"variação do dia {m['var_pct']}%, RSI14 {m['rsi']}, MA20 {m['ma20']}, "
        f"MA50 {m['ma50']}, volume z-score {m['vol_z']}, sinal técnico {m['sinal']}"
        for m in metricas
    ]
    dados = "\n".join(linhas)
    return f"""Você explica o mercado para quem está começando a investir no Brasil.

Dados do último fechamento:
{dados}

Responda SOMENTE um JSON com uma chave para cada ticker acima, neste formato:
{{"TICKER": {{"resumo": "1-2 frases sobre o movimento", "drivers": "1-2 frases sobre o que os indicadores mostram", "risco": "1-2 frases sobre riscos"}}}}

Use apenas os dados fornecidos. Não invente notícias, eventos ou números. Não recomende compra nem venda."""


def chamar_llm(prompt):
    from groq import Groq  # só é necessário quando há chave

    resposta = Groq().chat.completions.create(
        model=os.getenv("GROQ_MODEL") or MODELO_PADRAO,
        messages=[{"role": "user", "content": prompt}],
        response_format={"type": "json_object"},
    )
    return json.loads(resposta.choices[0].message.content)


def _pct(valor):
    return f"{abs(valor):.2f}".replace(".", ",") + "%"


def por_regras(m):
    """Mesmo formato da IA, só com o que os números dizem."""
    if m["var_pct"] == 0:
        movimento = f"{m['nome']} ficou estável no último fechamento."
    else:
        verbo = "subiu" if m["var_pct"] > 0 else "caiu"
        movimento = f"{m['nome']} {verbo} {_pct(m['var_pct'])} no último fechamento."

    if m["ma20"] is None:
        media = "Ainda não há dias suficientes para comparar com a média de 20 dias."
    else:
        lado = "acima" if m["preco"] > m["ma20"] else "abaixo"
        media = f"O preço está {lado} da média dos últimos 20 dias."

    rsi = m["rsi"]
    if rsi is not None and rsi >= 70:
        risco = "A alta recente foi forte, e movimentos assim costumam perder força."
    elif rsi is not None and rsi <= 30:
        risco = "A queda recente foi forte, e não dá para saber se ela já terminou."
    else:
        risco = "Os indicadores estão sem exageros, mas isso não garante o que vem depois."
    return {"resumo": movimento, "drivers": media, "risco": risco, "fonte": "regras"}


def _valida(texto):
    return isinstance(texto, dict) and all(
        isinstance(texto.get(c), str) and texto[c].strip() for c in CAMPOS)


def explicar(metricas):
    """{ticker: {resumo, drivers, risco, fonte}}, com fonte 'ia' ou 'regras'."""
    respostas = {}
    if os.getenv("GROQ_API_KEY"):
        try:
            respostas = chamar_llm(montar_prompt(metricas))
        except Exception as e:  # a IA é um extra: não pode derrubar a atualização
            print(f"AVISO: a IA não respondeu ({type(e).__name__}); usando textos por regras.")
    if not isinstance(respostas, dict):
        respostas = {}
    return {
        m["ticker"]: {**{c: respostas[m["ticker"]][c] for c in CAMPOS}, "fonte": "ia"}
        if _valida(respostas.get(m["ticker"])) else por_regras(m)
        for m in metricas
    }
