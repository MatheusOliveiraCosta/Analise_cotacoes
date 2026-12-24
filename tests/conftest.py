import os
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ))
# Banco de teste separado, definido antes de importar db.py
os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mkdtemp()}/teste.db"
os.environ["GROQ_API_KEY"] = ""

import pandas as pd  # noqa: E402
import pytest  # noqa: E402

from indicadores import ATIVOS  # noqa: E402

AGORA = datetime(2026, 12, 23, 22, 30, tzinfo=timezone.utc)  # quarta, 19h30 em Brasília


def historico(ticker, ate="2026-12-23"):
    """Imita o yfinance: um ano de preços, com fuso; cripto todos os dias, B3 só dias úteis."""
    cripto = ATIVOS[ticker]["classe"] == "CRYPTO"
    dias = pd.date_range(end=ate, periods=365 if cripto else 250, freq="D" if cripto else "B",
                         tz="UTC" if cripto else "America/Sao_Paulo")
    preco = [100 + i * 0.1 + (i % 7) for i in range(len(dias))]
    return pd.DataFrame({"Open": preco, "High": [p + 2 for p in preco], "Low": [p - 2 for p in preco],
                         "Close": preco, "Volume": [1000 + (i % 5) * 100 for i in range(len(dias))],
                         "Dividends": 0.0}, index=dias)


@pytest.fixture
def carregado(monkeypatch):
    """Roda o ETL inteiro com cotações falsas, sem internet."""
    import etl_pipeline
    original = etl_pipeline.transformar_dados
    monkeypatch.setattr(etl_pipeline, "extrair_dados", historico)
    monkeypatch.setattr(etl_pipeline, "transformar_dados", lambda df, t: original(df, t, AGORA))
    etl_pipeline.gerar_analise()
