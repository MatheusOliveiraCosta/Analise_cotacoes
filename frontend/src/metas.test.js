import assert from "node:assert/strict";
import { test } from "node:test";
import { ABAS } from "./categorias.js";
import { faltaPara100, lerPorcentagem, limparMetas, textoDaPorcentagem, TIPOS } from "./metas.js";

test("entende a porcentagem com vírgula, com ponto e com o sinal de %", () => {
  const casos = { 40: 40, "33,3": 33.3, "33.3": 33.3, "12,25": 12.25, " 50% ": 50, "7 %": 7, 100: 100, 0: 0, "0,5": 0.5 };
  for (const [texto, esperado] of Object.entries(casos)) assert.equal(lerPorcentagem(texto), esperado, texto);
});

test("campo em branco vale zero: a pessoa não quer ter aquele tipo", () => {
  assert.equal(lerPorcentagem(""), 0);
  assert.equal(lerPorcentagem("  "), 0);
});

test("texto que não é uma porcentagem de 0 a 100 é recusado em vez de adivinhado", () => {
  for (const texto of ["abc", "-10", "101", "100,01", "33,333", "1.500", "1,2,3", ",", "%", "1e1"]) assert.equal(lerPorcentagem(texto), null, texto);
});

test("diz quanto falta para 100%, e fica negativo quando passa", () => {
  assert.equal(faltaPara100({}), 100);
  assert.equal(faltaPara100({ CRIPTO: 30, FII: 50 }), 20);
  assert.equal(faltaPara100({ CRIPTO: 60, FII: 50 }), -10);
});

test("casas decimais não atrapalham a soma", () => {
  // No JavaScript, 0.1 + 0.2 dá 0.30000000000000004
  assert.equal(faltaPara100({ CRIPTO: 0.1, FII: 0.2, ETF: 99.7 }), 0);
  assert.equal(faltaPara100({ CRIPTO: 33.33, FII: 33.33, ETF: 33.34 }), 0);
  assert.equal(faltaPara100({ CRIPTO: 33.33, FII: 33.33, ETF: 33.33 }), 0.01);
});

test("metas que somam 100% são aceitas, sem os tipos zerados", () => {
  assert.deepEqual(limparMetas({ FII: 60, CRIPTO: 40, ETF: 0 }), { CRIPTO: 40, FII: 60 });
  assert.deepEqual(limparMetas({ MOEDA: 100 }), { MOEDA: 100 });
});

test("metas que não somam 100% ou têm valor estranho são recusadas por inteiro", () => {
  const ruins = [{}, { FII: 99.99 }, { FII: 60, CRIPTO: 41 }, { FII: 110, CRIPTO: -10 }, { FII: "100" }, { FII: NaN }, { FII: 100, ACOES: 5 },
    { FII: 99.999, CRIPTO: 0.001 }, null, undefined, 100, "100", [100]];
  for (const m of ruins) assert.equal(limparMetas(m), null, JSON.stringify(m));
});

test("a porcentagem guardada volta para o campo sem mudar de valor", () => {
  for (const v of [100, 33.3, 12.25, 0.5]) assert.equal(lerPorcentagem(textoDaPorcentagem(v)), v);
  assert.equal(textoDaPorcentagem(33.3), "33,3");
});

test("cada ativo do site cabe em um tipo de meta, com o mesmo nome das abas", () => {
  for (const tipo of TIPOS) assert.ok(ABAS[tipo]?.filtro({ cat: tipo }), tipo);
  assert.deepEqual(Object.keys(ABAS).filter((k) => !TIPOS.includes(k)), ["FAVORITOS", "DESTAQUES", "MEME"]);
});
