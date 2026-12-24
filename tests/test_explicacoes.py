import explicacoes

M = {"ticker": "BTC-USD", "nome": "Bitcoin", "moeda": "USD", "preco": 110.0, "var_pct": 1.5, "rsi": 55.0,
     "ma20": 100.0, "ma50": 95.0, "vol_z": 0.1, "sinal": "NEUTRO"}
BOA = {"resumo": "a", "drivers": "b", "risco": "c"}


def test_sem_chave_usa_regras(monkeypatch):
    monkeypatch.setattr(explicacoes, "chamar_llm", lambda p: 1 / 0)
    d = explicacoes.explicar([M])["BTC-USD"]
    assert d["fonte"] == "regras" and d["resumo"] == "Bitcoin subiu 1,50% no último fechamento."
    assert "acima da média" in d["drivers"]


def test_com_chave_usa_a_ia(monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "x")
    monkeypatch.setattr(explicacoes, "chamar_llm", lambda p: {"BTC-USD": BOA})
    assert explicacoes.explicar([M])["BTC-USD"] == {**BOA, "fonte": "ia"}


def test_ia_com_erro_ou_fora_do_formato_cai_nas_regras(monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "x")
    for resposta in ({}, [], {"BTC-USD": {"resumo": "só isso"}}, {"BTC-USD": {**BOA, "risco": " "}}):
        monkeypatch.setattr(explicacoes, "chamar_llm", lambda p, r=resposta: r)
        assert explicacoes.explicar([M])["BTC-USD"]["fonte"] == "regras"
    monkeypatch.setattr(explicacoes, "chamar_llm", lambda p: 1 / 0)
    assert explicacoes.explicar([M])["BTC-USD"]["fonte"] == "regras"


def test_queda_estavel_e_sem_media():
    assert "caiu 2,00%" in explicacoes.por_regras({**M, "var_pct": -2.0})["resumo"]
    assert "estável" in explicacoes.por_regras({**M, "var_pct": 0})["resumo"]
    assert "não há dias suficientes" in explicacoes.por_regras({**M, "ma20": None, "rsi": None})["drivers"]
