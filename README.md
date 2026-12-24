# CoinView

Mais de 27 mil ativos explicados para quem está começando: criptomoedas, memecoins, moedas do mundo todo e fundos de investimento. O painel mostra o preço, a tendência e o que os números querem dizer, em linguagem simples.

**No ar:** https://coinview-brasil.vercel.app

![Painel no modo escuro](docs/painel.png)

![Painel no modo claro](docs/painel-claro.png)

<p align="center">
  <img src="docs/celular.png" width="260" alt="Resumo do mercado no celular, modo escuro">
  <img src="docs/celular-detalhe.png" width="260" alt="Detalhe de um fundo no celular, modo claro">
</p>

> Os preços vêm de fontes públicas e podem ter atraso ou erro. O painel é informativo e **não é recomendação de investimento**.

## O que ele acompanha

| Mercado | Quantos | Atualização | Fonte |
| --- | --- | --- | --- |
| Criptomoedas e memecoins | cerca de 1.400 | ao vivo nas cerca de 330 negociadas na Binance; as outras, 4 vezes por dia | Binance e CoinGecko |
| Moedas de países e metais | 160 | a cada minuto nas 43 principais; as outras, uma vez por dia | AwesomeAPI e Frankfurter |
| Fundos da bolsa (FIIs, ETFs, Fiagros e infraestrutura) | cerca de 700 | a cada 5 minutos, com atraso de cerca de 30 | brapi e Yahoo Finance |
| Fundos de investimento | cerca de 25 mil | uma vez por dia útil | CVM |

## Planejar

A página [Planejar](https://coinview-brasil.vercel.app/#planejar) mostra quanto sobra no mês, quando a dívida acaba, quando a reserva de emergência fica pronta e o que muda ao cortar gastos. Também tem um questionário de perfil e uma lista dos riscos de cada tipo de investimento.

- **Sem cadastro.** As contas rodam no navegador e nada é enviado. As respostas só ficam guardadas ali se a pessoa pedir.
- **Não recomenda carteira.** Recomendar investimentos para o caso de alguém é atividade regulada (Resolução CVM 19). A lista de riscos é igual para todos os perfis.

## Como funciona

```text
GitHub Actions ─▶ coleta/ (Python) ─▶ branch "dados" (JSON) ─┐
                                                             ├─▶ site (React)
Binance, AwesomeAPI e brapi ─── preços do dia, ao vivo ──────┘
```

- **Sem servidor.** As listas prontas ficam na branch `dados`, sempre com um único commit, para o repositório não crescer. O navegador busca os preços ao vivo direto nas fontes.
- **Se uma fonte cai, o resto continua.** Cada parte da coleta é independente e mantém os últimos dados bons.
- **O arquivo dos fundos é grande** e só é baixado quando alguém abre essa aba ou faz uma busca.
- **Destaques.** Seis ativos também passam por `etl_pipeline.py`, com banco, API própria (`api.py`) e explicação por IA opcional.

## Decisões que evitam números errados

- **Símbolo repetido não basta.** Existem várias moedas com a mesma sigla. Só fica ao vivo a que tem, na Binance, um preço parecido com o do CoinGecko.
- **Período é de calendário, não de linhas.** A B3 tem cerca de 21 pregões por mês, mas cripto negocia todo dia.
- **O dia em andamento fica de fora dos indicadores**, porque distorce a força e o volume.
- **Cota que salta mais de 50% em uma semana** costuma ser desdobramento, e não ganho: o painel não mostra o retorno de 12 meses desses fundos.
- **Maiores altas e quedas** só consideram ativos com negócio suficiente.

## Design

- **Modo claro e escuro.** O site começa no modo do aparelho e lembra a sua escolha. As cores ficam em `frontend/src/index.css`.
- **Favoritos sem cadastro.** A estrela guarda o ativo no navegador, e quem tem favoritos começa por eles.
- **Cada ativo tem um link**, como `#/cripto/bitcoin`, `#/moeda/usd` ou `#/bolsa/mxrf11`.
- **Busca, abas e ordenação.** A tecla `/` leva direto à busca.
- **Forma com significado.** Símbolo redondo cheio é criptomoeda, só com contorno é moeda de país e quadrado é fundo.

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

O site lê a branch `dados`; sem internet, usa a cópia de `frontend/public/dados`. Para gerar os dados no seu computador: `python -m coleta PASTA`. 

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
cd frontend && npx playwright install chromium && npm test && npm run build && npm run test:e2e
```
