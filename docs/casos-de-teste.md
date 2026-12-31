# Casos de teste: metas da carteira

Na página [Minha carteira](https://coinview-brasil.vercel.app/#carteira), a pessoa escreve quanto quer ter em cada tipo de investimento, em %. O site só guarda as metas se elas estiverem certas.

## Regras testadas

1. Cada campo aceita de 0 a 100, com até duas casas decimais, usando vírgula ou ponto.
2. Campo em branco vale zero.
3. A soma dos campos precisa ser exatamente 100%.
4. Se algo estiver errado, nada é guardado e a tela diz o motivo.

## Como os valores foram escolhidos

**Partição de equivalência:** separa as entradas em grupos que o site deve tratar do mesmo jeito. Basta testar um valor de cada grupo.

| Grupo | Exemplo | Esperado | Caso |
| --- | --- | --- | --- |
| Número inteiro de 0 a 100 | `40` | aceita | CT01 |
| Número com vírgula ou ponto | `33,3` e `66.7` | aceita | CT02 |
| Texto que não é número | `abc` | recusa | CT03 |
| Mais de duas casas decimais | `12,345` | recusa | CT04 |
| Menor que 0 | `-0,01` | recusa | CT05 |
| Maior que 100 | `100,01` | recusa | CT08 |

**Valor-limite:** testa a borda de cada regra e os vizinhos dela, onde é comum trocar `<` por `<=`. O menor passo aqui é 0,01.

| Regra | Logo abaixo | No limite | Logo acima |
| --- | --- | --- | --- |
| Mínimo do campo | `-0,01` (CT05) | `0` (CT06) | `0,01` (CT07) |
| Máximo do campo | `99,99` (CT07) | `100` (CT06) | `100,01` (CT08) |
| Soma das metas | `99,99` (CT09) | `100` (CT01) | `100,01` (CT10) |

## Casos

**Antes de cada caso:** abrir a página Minha carteira sem metas guardadas e clicar em "Definir metas".
**Passos:** preencher os campos da tabela, deixar os outros em branco e clicar em "Guardar metas".

| Caso | Técnica | Criptomoedas | Fundos imobiliários | Resultado esperado | Resultado |
| --- | --- | --- | --- | --- | --- |
| CT01 | Partição e limite | `40` | `60` | Mostra "Soma: 100%. Tudo certo." e guarda as duas metas | Passou |
| CT02 | Partição | `33,3` | `66.7` | Entende a vírgula e o ponto, e guarda 33,3% e 66,7% | Passou |
| CT03 | Partição | `abc` | em branco | Mostra o **aviso do campo** e não guarda | Passou |
| CT04 | Partição | `12,345` | em branco | Mostra o **aviso do campo** e não guarda, em vez de arredondar | Passou |
| CT05 | Partição e limite | `-0,01` | em branco | Mostra o **aviso do campo** e não guarda | Passou |
| CT06 | Limite | `0` | `100` | Guarda só Fundos imobiliários, com 100% | Passou |
| CT07 | Limite | `0,01` | `99,99` | Mostra "Soma: 100%. Tudo certo." e guarda as duas metas | Passou |
| CT08 | Partição e limite | `100,01` | em branco | Mostra o **aviso do campo** e não guarda | Passou |
| CT09 | Limite | `50` | `49,99` | Mostra "Soma: 99,99%. Falta 0,01% para 100%." e não guarda | Passou |
| CT10 | Limite | `50` | `50,01` | Mostra "Soma: 100,01%. Passou 0,01% de 100%." e não guarda | Passou |

**Aviso do campo:** "Escreva um número de 0 a 100, como 25 ou 12,5."

## Execução

- **Data:** 31/12/2026
- **Versão:** commit `f3b7b8b`
- **Ambiente:** site compilado, no Chromium, em tamanho de celular (Pixel 7) e de computador
- **Como:** com um roteiro temporário no Playwright, que também conferiu o que ficou guardado no navegador
- **Resultado:** 10 de 10 casos passaram nos dois tamanhos de tela, sem defeitos encontrados

## Testes automáticos relacionados

Outros testes da mesma regra rodam a cada pull request:

- [`metas.test.js`](../frontend/src/metas.test.js): leitura da porcentagem e conta da soma
- [`metas.spec.js`](../frontend/e2e/metas.spec.js): preencher, editar e apagar as metas na tela
