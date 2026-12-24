import assert from "node:assert/strict";
import { test } from "node:test";
import { duracao, mesDaqui, perfilDe, simular, sobraDoMes, tempo } from "./planejar.js";

const base = { renda: 3000, essenciais: 1500, outros: 700, parcela: 0, divida: 0, juros: 0, guardado: 0, aporte: 500, mesesDeReserva: 6, objetivo: 0 };
const fim = (r, id) => r.etapas.find((e) => e.id === id)?.fim;

test("sobra do mês, inclusive negativa", () => {
  assert.equal(sobraDoMes(base), 800);
  assert.equal(sobraDoMes({ ...base, renda: 2000, parcela: 300 }), -500);
});

test("só reserva: 9.000 guardando 500 leva 18 meses", () => {
  const r = simular(base);
  assert.equal(r.meta, 9000);
  assert.equal(fim(r, "reserva"), 18);
  assert.equal(duracao(r), 18);
});

test("o que já está guardado conta, e o excesso vai para o objetivo", () => {
  assert.equal(fim(simular({ ...base, guardado: 4000 }), "reserva"), 10);
  const r = simular({ ...base, guardado: 10000, objetivo: 2000 });
  assert.equal(fim(r, "reserva"), 0);
  assert.equal(fim(r, "objetivo"), 2);
});

test("dívida sem juros: a parcela liberada passa a ser guardada", () => {
  // 1.200 a 200 de parcela + 400 = 2 meses; depois 600 por mês até 9.000 = 15
  const r = simular({ ...base, divida: 1200, parcela: 200, aporte: 400 });
  assert.equal(fim(r, "divida"), 2);
  assert.equal(fim(r, "reserva"), 17);
});

test("dívida com juros confere com a fórmula da tabela Price", () => {
  const r = simular({ ...base, divida: 5000, juros: 5, parcela: 300, aporte: 200 });
  const meses = Math.ceil(-Math.log(1 - (5000 * 0.05) / 500) / Math.log(1.05));
  assert.equal(fim(r, "divida"), meses);
  assert.ok(r.juros > 0);
});

test("se os juros passam do que é pago, avisa que a dívida cresce", () => {
  const r = simular({ ...base, divida: 5000, juros: 12, parcela: 300, aporte: 200 });
  assert.equal(r.dividaCresce, true);
  assert.equal(duracao(r), null);
});

test("sem nada para guardar, não promete data", () => {
  assert.equal(duracao(simular({ ...base, aporte: 0 })), null);
  assert.equal(duracao(simular({ ...base, aporte: NaN })), null);
});

test("tempo e data por extenso", () => {
  assert.equal(tempo(18), "1 ano e 6 meses");
  assert.equal(tempo(1), "1 mês");
  assert.equal(mesDaqui(1, new Date(2026, 11, 31)), "janeiro de 2027");
});

test("perfil: prazo curto ou medo de queda seguram o resultado", () => {
  const r = (prazo, queda, objetivo, experiencia, renda) => perfilDe({ prazo, queda, objetivo, experiencia, renda });
  assert.equal(r(0, 2, 2, 2, 2), "conservador");
  assert.equal(r(2, 0, 2, 2, 2), "conservador");
  assert.equal(r(1, 1, 1, 1, 1), "moderado");
  assert.equal(r(2, 2, 2, 1, 1), "arrojado");
  assert.equal(r(2, 1, 2, 2, 2), "moderado");
  assert.equal(perfilDe({ prazo: 1 }), null);
});
