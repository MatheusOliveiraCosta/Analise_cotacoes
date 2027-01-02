import assert from "node:assert/strict";
import { test } from "node:test";
import { lerArquivo, montarArquivo, nomeDoArquivo } from "./arquivo.js";

const ITENS = [{ id: "b:MXRF11", quantidade: 1500 }, { id: "c:bitcoin", quantidade: 0.00000001 }];
const METAS = { CRIPTO: 33.3, FII: 66.7 };
/** Um arquivo certo, com as partes que o teste quiser trocar. */
const arquivo = (trocas) => JSON.stringify({ site: "CoinView", versao: 1, carteira: ITENS, metas: METAS, ...trocas });
const recusa = (texto, motivo) => {
  const lido = lerArquivo(texto);
  assert.match(lido.erro ?? "aceitou", motivo, texto);
  assert.deepEqual(Object.keys(lido), ["erro"], texto); // nada do conteúdo escapa junto com o erro
};

test("o que foi exportado volta igual ao importar", () => {
  assert.deepEqual(lerArquivo(montarArquivo(ITENS, METAS)), { itens: ITENS, metas: METAS });
  assert.deepEqual(lerArquivo(montarArquivo(ITENS, null)), { itens: ITENS, metas: null });
  assert.deepEqual(lerArquivo(montarArquivo([], METAS)), { itens: [], metas: METAS });
});

test("arquivo que não é uma carteira do CoinView é recusado", () => {
  for (const texto of ["", "isto não é json", "null", "[]", "7", '"CoinView"', "{}", arquivo({ site: "Outro" }), arquivo({ carteira: undefined }), arquivo({ carteira: {} })]) {
    recusa(texto, /não é uma carteira exportada do CoinView/);
  }
});

test("arquivo de outra versão é recusado em vez de lido pela metade", () => {
  for (const versao of [2, 0, "1", null, undefined]) recusa(arquivo({ versao }), /outra versão/);
});

test("um ativo com problema recusa o arquivo inteiro, para nada sumir sem aviso", () => {
  const ruins = [null, "b:MXRF11", {}, { id: "b:MXRF11" }, { id: "x:NADA", quantidade: 1 }, { id: 7, quantidade: 1 },
    { id: "m:USD", quantidade: "10" }, { id: "m:USD", quantidade: 0 }, { id: "m:USD", quantidade: -1 }];
  for (const ruim of ruins) recusa(arquivo({ carteira: [...ITENS, ruim] }), /ativo repetido ou com a quantidade errada/);
  recusa(arquivo().replace("1500", "1e999"), /ativo repetido/); // grande demais: o JavaScript lê como infinito
  recusa(arquivo({ carteira: [ITENS[0], { ...ITENS[0], quantidade: 2 }] }), /ativo repetido/);
});

test("metas que não somam 100% recusam o arquivo inteiro", () => {
  for (const metas of [{ FII: 90 }, { FII: 100, ACOES: 5 }, { FII: "100" }, [], "100", 0]) recusa(arquivo({ metas }), /metas do arquivo/);
});

test("arquivo sem ativos e sem metas não tem o que importar", () => {
  recusa(arquivo({ carteira: [], metas: null }), /está vazio/);
});

test("campo desconhecido não entra na carteira", () => {
  const texto = arquivo({ extra: 1, carteira: [{ id: "m:USD", quantidade: 5, preco: 99 }] });
  assert.deepEqual(lerArquivo(texto), { itens: [{ id: "m:USD", quantidade: 5 }], metas: METAS });
});

test("o nome do arquivo leva a data do aparelho", () => {
  assert.equal(nomeDoArquivo(new Date(2027, 0, 2, 23, 30)), "carteira-coinview-2027-01-02.json");
});
