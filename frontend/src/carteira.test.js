import assert from "node:assert/strict";
import { test } from "node:test";
import { calcularCarteira, limparItens, valorDoAtivo } from "./carteira.js";

const item = (id, quantidade, precoEmReais) => ({ id, quantidade, precoEmReais });
const partes = (r) => r.ativos.map((a) => a.parte);

test("valor é a quantidade vezes o preço, inclusive com quantidade quebrada", () => {
  assert.equal(valorDoAtivo(10, 9.5), 95);
  assert.equal(valorDoAtivo(0.5, 300000), 150000);
  assert.equal(valorDoAtivo(0, 9.5), 0);
});

test("sem preço ou quantidade que sirva, o valor é desconhecido, e não zero", () => {
  for (const preco of [null, undefined, NaN, Infinity, 0, -1, "10"]) assert.equal(valorDoAtivo(10, preco), null);
  for (const quantidade of [null, undefined, NaN, Infinity, -1, "10"]) assert.equal(valorDoAtivo(quantidade, 10), null);
});

test("cada ativo mostra o valor e a sua parte do total", () => {
  const r = calcularCarteira([item("b:MXRF11", 10, 10), item("m:USD", 60, 5)]);
  assert.equal(r.total, 400);
  assert.deepEqual(r.ativos.map((a) => a.valor), [100, 300]);
  assert.deepEqual(partes(r), [25, 75]);
});

test("as partes somam 100% mesmo quando a divisão não é exata", () => {
  const soma = partes(calcularCarteira([item("a", 1, 10), item("b", 1, 10), item("c", 1, 10)])).reduce((s, p) => s + p, 0);
  assert.ok(Math.abs(soma - 100) < 1e-9);
});

test("se falta um preço, mostra os valores conhecidos, mas não inventa total nem porcentagem", () => {
  const r = calcularCarteira([item("a", 10, 10), item("b", 2, null)]);
  assert.deepEqual(r.ativos.map((a) => a.valor), [100, null]);
  assert.equal(r.total, null);
  assert.deepEqual(partes(r), [null, null]);
});

test("carteira vazia ou só com quantidade zero não divide por zero", () => {
  assert.deepEqual(calcularCarteira([]), { ativos: [], total: 0 });
  const r = calcularCarteira([item("a", 0, 10)]);
  assert.equal(r.total, 0);
  assert.deepEqual(partes(r), [null]);
});

test("não altera a lista recebida", () => {
  const itens = [item("a", 1, 10)];
  calcularCarteira(itens);
  assert.deepEqual(itens, [item("a", 1, 10)]);
});

test("ao ler dados guardados, fica só o que é um ativo com quantidade maior que zero", () => {
  const bom = { id: "c:bitcoin", quantidade: 0.5 };
  const ruins = [null, 7, "c:bitcoin", [], {}, { id: "x:nada", quantidade: 1 }, { id: "b:", quantidade: 1 }, { id: 3, quantidade: 1 },
    ...[0, -1, NaN, Infinity, "2", null].map((quantidade) => ({ id: "m:USD", quantidade }))];
  assert.deepEqual(limparItens([...ruins, bom]), [bom]);
  for (const dados of [null, undefined, {}, "[]", 3]) assert.deepEqual(limparItens(dados), []);
});

test("ao ler dados guardados, um ativo repetido entra uma vez só e campos a mais são descartados", () => {
  assert.deepEqual(limparItens([{ id: "m:USD", quantidade: 1, extra: "x" }, { id: "m:USD", quantidade: 9 }]), [{ id: "m:USD", quantidade: 1 }]);
});
