import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

// Versão mínima do localStorage, que o Node não tem.
let guardado, bloqueado;
const seLiberado = (f) => (...args) => { if (bloqueado) throw new Error("bloqueado"); return f(...args); };
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: seLiberado((k) => guardado.get(k) ?? null),
    setItem: seLiberado((k, v) => { guardado.set(k, String(v)); }),
    removeItem: seLiberado((k) => { guardado.delete(k); }),
  },
});
globalThis.addEventListener = () => {};

let visita = 0;
/** Cada importação com endereço diferente roda o arquivo de novo, como abrir a página outra vez. */
const abrirPagina = () => import(`./metas-salvas.js?visita=${++visita}`);

beforeEach(() => { guardado = new Map(); bloqueado = false; });

test("sem nada guardado, não existe meta nenhuma: o site não sugere uma", async () => {
  assert.equal((await abrirPagina()).metas(), null);
});

test("as metas continuam lá ao abrir a página de novo", async () => {
  assert.equal((await abrirPagina()).guardarMetas({ FII: 60, CRIPTO: 40 }), true);
  assert.deepEqual((await abrirPagina()).metas(), { CRIPTO: 40, FII: 60 });
});

test("metas que não somam 100% são recusadas e não estragam as que já estavam guardadas", async () => {
  const p = await abrirPagina();
  p.guardarMetas({ FII: 100 });
  assert.equal(p.guardarMetas({ FII: 60 }), false);
  assert.deepEqual((await abrirPagina()).metas(), { FII: 100 });
});

test("apagar as metas não mexe na carteira", async () => {
  guardado.set("carteira", '[{"id":"m:USD","quantidade":5}]');
  const p = await abrirPagina();
  p.guardarMetas({ FII: 100 });
  assert.equal(p.apagarMetas(), true);
  assert.equal(p.metas(), null);
  assert.deepEqual([...guardado.keys()], ["carteira"]);
});

test("dado estragado no navegador é o mesmo que não ter metas", async () => {
  for (const texto of ["{isto não é json", "null", "[]", '{"FII":50}']) {
    guardado.set("metas", texto);
    assert.equal((await abrirPagina()).metas(), null);
  }
});

test("com o armazenamento bloqueado, vale até fechar a página e avisa que não guardou", async () => {
  bloqueado = true;
  const p = await abrirPagina();
  assert.equal(p.guardarMetas({ FII: 100 }), false);
  assert.deepEqual(p.metas(), { FII: 100 });
});
