import assert from "node:assert/strict";
import { test } from "node:test";
import { lerDinheiro, simularAporte } from "./aporte.js";

const ativo = (cat, valor) => ({ a: { cat }, valor });
const CARTEIRA = [ativo("CRIPTO", 2500), ativo("FII", 1500)];
const recebe = (r) => Object.fromEntries(r.tipos.map((x) => [x.tipo, x.recebe]));

test("o valor vai para o tipo que está abaixo da meta, e quem está acima não recebe", () => {
  const r = simularAporte(CARTEIRA, { CRIPTO: 40, FII: 60 }, 1000);
  assert.deepEqual(r.tipos, [
    { tipo: "CRIPTO", recebe: 0, antes: 62.5, depois: 50, meta: 40 },
    { tipo: "FII", recebe: 1000, antes: 37.5, depois: 50, meta: 60 },
  ]);
  assert.equal(r.situacao, "perto");
});

test("com mais de um tipo abaixo da meta, divide na proporção do que falta em cada um", () => {
  // Com R$ 5.000 no total, faltam R$ 1.000 em FII e R$ 500 em ETF: dois terços e um terço
  const r = simularAporte(CARTEIRA, { CRIPTO: 40, FII: 50, ETF: 10 }, 1000);
  assert.deepEqual(recebe(r), { CRIPTO: 0, FII: 666.67, ETF: 333.33 });
});

test("com o valor certo, a carteira fica igual à meta, e um valor maior mantém", () => {
  for (const aporte of [2250, 10000]) {
    const r = simularAporte(CARTEIRA, { CRIPTO: 40, FII: 60 }, aporte);
    assert.equal(r.situacao, "igual");
    assert.deepEqual(r.tipos.map((x) => x.depois), [40, 60]);
  }
});

test("carteira que já está na meta recebe na proporção da própria meta", () => {
  const r = simularAporte([ativo("CRIPTO", 400), ativo("FII", 600)], { CRIPTO: 40, FII: 60 }, 100);
  assert.deepEqual(recebe(r), { CRIPTO: 40, FII: 60 });
  assert.equal(r.situacao, "igual");
});

test("a divisão em centavos soma exatamente o valor, sem sobrar nem faltar", () => {
  const metas = { CRIPTO: 33.3, MOEDA: 33.3, FII: 33.4 };
  for (const aporte of [0.01, 0.02, 1, 10.01, 99.99, 1234.57]) {
    const { tipos } = simularAporte([ativo("ETF", 777.77), ativo("FII", 3.1)], metas, aporte);
    const centavos = tipos.map((x) => Math.round(x.recebe * 100));
    assert.equal(centavos.reduce((s, c) => s + c, 0), Math.round(aporte * 100));
    assert.ok(centavos.every((c) => c >= 0));
  }
});

test("tipo sem meta nunca recebe", () => {
  assert.deepEqual(recebe(simularAporte([ativo("MOEDA", 500)], { FII: 100 }, 50)), { MOEDA: 0, FII: 50 });
});

test("avisa quando o valor é pequeno demais para mudar as porcentagens", () => {
  assert.equal(simularAporte([ativo("CRIPTO", 625000), ativo("FII", 375000)], { CRIPTO: 40, FII: 60 }, 0.01).situacao, "quase");
});

test("sem o valor de todos os ativos, com a carteira vazia ou sem aporte, não há simulação", () => {
  assert.equal(simularAporte([ativo("CRIPTO", 100), ativo("FII", null)], { CRIPTO: 100 }, 100), null);
  assert.equal(simularAporte([], { CRIPTO: 100 }, 100), null);
  for (const aporte of [null, 0, -1, NaN]) assert.equal(simularAporte(CARTEIRA, { FII: 100 }, aporte), null);
});

test("lê dinheiro do jeito que a pessoa escreve", () => {
  const casos = { "1000": 1000, "1.000": 1000, "1.500,50": 1500.5, "1500.50": 1500.5, "0,01": 0.01, "R$ 200": 200, " 50 ": 50 };
  for (const [texto, valor] of Object.entries(casos)) assert.equal(lerDinheiro(texto), valor, texto);
});

test("recusa o que não é um valor em reais, em vez de arredondar ou adivinhar", () => {
  for (const texto of ["", "abc", "0", "-10", "10,555", "0,001", "1,2,3", "9".repeat(20)]) assert.equal(lerDinheiro(texto), null, texto);
});
