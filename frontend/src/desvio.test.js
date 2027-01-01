import assert from "node:assert/strict";
import { test } from "node:test";
import { calcularDesvios, textoDoDesvio } from "./desvio.js";

const ativo = (cat, valor) => ({ a: { cat }, valor });

test("compara a parte de cada tipo hoje com a meta, em pontos", () => {
  const r = calcularDesvios([ativo("CRIPTO", 2500), ativo("FII", 1500)], { CRIPTO: 40, FII: 60 });
  assert.deepEqual(r, [
    { tipo: "CRIPTO", valor: 2500, atual: 62.5, meta: 40, valorDaMeta: 1600, desvio: 22.5 },
    { tipo: "FII", valor: 1500, atual: 37.5, meta: 60, valorDaMeta: 2400, desvio: -22.5 },
  ]);
});

test("soma os ativos do mesmo tipo antes de comparar", () => {
  const [cripto] = calcularDesvios([ativo("CRIPTO", 100), ativo("FII", 200), ativo("CRIPTO", 100)], { CRIPTO: 50, FII: 50 });
  assert.equal(cripto.valor, 200);
  assert.equal(cripto.desvio, 0);
});

test("tipo com meta e sem ativo aparece com zero, e tipo com ativo e sem meta também entra", () => {
  const r = calcularDesvios([ativo("MOEDA", 500)], { ETF: 100 });
  assert.deepEqual(r.map((x) => [x.tipo, x.atual, x.meta, x.desvio]), [["MOEDA", 100, 0, 100], ["ETF", 0, 100, -100]]);
});

test("o desvio é a diferença entre os números que aparecem na tela", () => {
  // 1/3 é 33,3333...%: na tela vira 33,33%, e 33,33 - 33,3 precisa dar 0,03, sem 0,0299999
  const r = calcularDesvios([ativo("CRIPTO", 1), ativo("FII", 2)], { CRIPTO: 33.3, FII: 66.7 });
  assert.deepEqual(r.map((x) => [x.atual, x.desvio]), [[33.33, 0.03], [66.67, -0.03]]);
});

test("se falta o valor de um ativo, não há comparação", () => {
  assert.equal(calcularDesvios([ativo("CRIPTO", 100), ativo("FII", null)], { CRIPTO: 100 }), null);
});

test("carteira vazia ou ativo de tipo desconhecido não gera comparação", () => {
  assert.equal(calcularDesvios([], { CRIPTO: 100 }), null);
  assert.equal(calcularDesvios([ativo("CRIPTO", 100), ativo(undefined, 100)], { CRIPTO: 100 }), null);
});

test("diz o desvio com palavras, no singular e no plural", () => {
  assert.equal(textoDoDesvio(22.5), "22,5 pontos acima da meta");
  assert.equal(textoDoDesvio(-10), "10 pontos abaixo da meta");
  assert.equal(textoDoDesvio(1), "1 ponto acima da meta");
  assert.equal(textoDoDesvio(-0.03), "0,03 ponto abaixo da meta");
  assert.equal(textoDoDesvio(0), "Na meta");
});
