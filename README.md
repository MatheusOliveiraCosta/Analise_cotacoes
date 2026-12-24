# Painel de Mercado

Criptomoedas e fundos imobiliários explicados para quem está começando. O painel mostra o preço, a tendência e o que os indicadores querem dizer, em linguagem simples.

![Painel no modo escuro](docs/painel.png)

![Painel no modo claro](docs/painel-claro.png)

<p align="center">
  <img src="docs/celular.png" width="260" alt="Resumo do mercado no celular, modo escuro">
  <img src="docs/celular-detalhe.png" width="260" alt="Detalhe de um fundo no celular, modo claro">
</p>

> Os preços são do último dia fechado, não em tempo real. O painel é informativo e **não é recomendação de investimento**.

## O que ele acompanha

| Criptomoedas | Fundos imobiliários |
| --- | --- |
| Bitcoin, Ethereum e Solana | MXRF11, HGLG11 e KNIP11 |

Para trocar os ativos, edite `ATIVOS` em `indicadores.py`.

## Como funciona

```text
Yahoo Finance ─▶ etl_pipeline.py ─▶ banco ─▶ api.py (FastAPI)
                  indicadores e              │
                  explicações                ▼
                                       exportar.py ─▶ arquivos JSON ─▶ site (React)
```

De segunda a sexta, às 19h30, o GitHub Actions busca as cotações, recalcula tudo e atualiza os arquivos que o site lê. Assim, o site publicado não precisa de servidor nem de banco no ar. Se a busca falhar, ele continua com os últimos dados.

## Decisões que evitam números errados

- **Período é de calendário, não de linhas.** A B3 tem cerca de 21 pregões por mês, mas cripto negocia todo dia. Contando linhas, "3 meses" de Bitcoin mostrariam só 63 dias.
- **O dia em andamento fica de fora.** Cripto nunca fecha, então a última cotação costuma ser parcial e distorce a variação e o volume.
- **Ou atualiza tudo, ou nada.** Se um ativo falhar, os dados anteriores continuam valendo.
- **A IA é opcional.** Sem chave, ou se a resposta vier fora do formato, a explicação é montada por regras.

## Design

- **Modo claro e escuro.** O site começa no modo do aparelho e lembra a sua escolha. As cores ficam em `frontend/src/index.css`.
- **Busca, abas e ordenação.** A tecla `/` leva direto à busca.
- **Forma com significado.** Símbolo redondo é criptomoeda; quadrado é fundo imobiliário.

## Tecnologias

Python · pandas · FastAPI · SQLAlchemy (SQLite ou MySQL) · Groq · React · Vite · Tailwind CSS · GitHub Actions · pytest · Playwright

## Rodar no seu computador

Precisa de Python 3.12+ e Node.js 22+.

```bash
pip install -r requirements.txt
python etl_pipeline.py            # busca as cotações
uvicorn api:app --reload          # API em http://localhost:8000/docs
```

Em outro terminal:

```bash
cd frontend
npm install
npm run dev                       # site em http://localhost:5173
```

O site usa os arquivos prontos de `frontend/public/dados`. Para usar a sua API, crie `frontend/.env.local` com `VITE_API_URL=http://localhost:8000`.

**Opcional:** copie `.env.example` para `.env` se quiser usar MySQL ou as explicações por IA.

## API

| Rota | Devolve |
| --- | --- |
| `GET /api/ativos` | Preço, variação, indicadores e sinal de cada ativo |
| `GET /api/ativos/{ticker}/serie?intervalo=1M` | Histórico do período: `1M`, `3M` ou `6M` |
| `GET /api/ativos/{ticker}/analise` | Explicação do ativo |
| `GET /api/analise` | Resumo da última análise |

## Testes

```bash
pip install -r requirements-dev.txt && python -m pytest
cd frontend && npx playwright install chromium && npm run build && npm run test:e2e
```
