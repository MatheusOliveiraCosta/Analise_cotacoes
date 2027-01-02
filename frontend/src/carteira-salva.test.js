import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

// O Node não tem o localStorage nem os avisos entre abas do navegador: aqui vai uma versão mínima dos dois.
let guardado, bloqueado, aoMudarEmOutraAba;
const seLiberado = (f) => (...args) => { if (bloqueado) throw new Error("bloqueado"); return f(...args); };
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: seLiberado((k) => guardado.get(k) ?? null),
    setItem: seLiberado((k, v) => { guardado.set(k, String(v)); }),
    removeItem: seLiberado((k) => { guardado.delete(k); }),
  },
});
globalThis.addEventListener = (tipo, f) => { if (tipo === "storage") aoMudarEmOutraAba = f; };

let visita = 0;
/** Cada importação com endereço diferente roda o arquivo de novo, como abrir a página outra vez. */
const abrirPagina = () => import(`./carteira-salva.js?visita=${++visita}`);

beforeEach(() => { guardado = new Map(); bloqueado = false; });

test("o que foi guardado continua lá ao abrir a página de novo", async () => {
  const antes = await abrirPagina();
  assert.deepEqual(antes.carteira(), []);
  assert.equal(antes.guardarAtivo("b:MXRF11", 10), true);
  assert.equal(antes.guardarAtivo("c:bitcoin", 0.5), true);
  const depois = await abrirPagina();
  assert.deepEqual(depois.carteira(), [{ id: "b:MXRF11", quantidade: 10 }, { id: "c:bitcoin", quantidade: 0.5 }]);
});

test("guardar um ativo que já existe troca a quantidade, sem repetir nem mudar a ordem", async () => {
  const p = await abrirPagina();
  p.guardarAtivo("b:MXRF11", 10);
  p.guardarAtivo("m:USD", 5);
  p.guardarAtivo("b:MXRF11", 12);
  assert.deepEqual(p.carteira(), [{ id: "b:MXRF11", quantidade: 12 }, { id: "m:USD", quantidade: 5 }]);
});

test("quantidade que não serve é recusada e não estraga a que já estava guardada", async () => {
  const p = await abrirPagina();
  p.guardarAtivo("m:USD", 5);
  for (const q of [0, -1, NaN, Infinity, "7", undefined]) assert.equal(p.guardarAtivo("m:USD", q), false);
  assert.deepEqual((await abrirPagina()).carteira(), [{ id: "m:USD", quantidade: 5 }]);
});

test("remover tira só o ativo escolhido", async () => {
  const p = await abrirPagina();
  p.guardarAtivo("b:MXRF11", 10);
  p.guardarAtivo("m:USD", 5);
  assert.equal(p.removerAtivo("b:MXRF11"), true);
  assert.deepEqual((await abrirPagina()).carteira(), [{ id: "m:USD", quantidade: 5 }]);
});

test("trocar a carteira põe a lista nova no lugar da antiga e a guarda", async () => {
  const p = await abrirPagina();
  p.guardarAtivo("b:MXRF11", 10);
  assert.equal(p.trocarCarteira([{ id: "m:USD", quantidade: 5 }, { id: "m:EUR", quantidade: 0 }]), true);
  assert.deepEqual((await abrirPagina()).carteira(), [{ id: "m:USD", quantidade: 5 }]); // a quantidade zero não entra
});

test("apagar tudo não deixa nada da carteira no navegador e não mexe no resto", async () => {
  guardado.set("favoritos", '["m:USD"]');
  const p = await abrirPagina();
  p.guardarAtivo("m:USD", 5);
  assert.equal(p.apagarCarteira(), true);
  assert.deepEqual(p.carteira(), []);
  assert.deepEqual([...guardado.keys()], ["favoritos"]);
});

test("dado estragado no navegador vira carteira vazia em vez de quebrar a página", async () => {
  for (const texto of ["{isto não é json", "null", '{"id":"m:USD"}']) {
    guardado.set("carteira", texto);
    assert.deepEqual((await abrirPagina()).carteira(), []);
  }
});

test("com o armazenamento bloqueado, vale até fechar a página e avisa que não guardou", async () => {
  bloqueado = true;
  const p = await abrirPagina();
  assert.equal(p.guardarAtivo("m:USD", 5), false);
  assert.deepEqual(p.carteira(), [{ id: "m:USD", quantidade: 5 }]);
  assert.equal(p.apagarCarteira(), false);
  assert.deepEqual(p.carteira(), []);
});

test("mudança feita em outra aba aparece nesta, e a de outros dados é ignorada", async () => {
  const p = await abrirPagina();
  guardado.set("carteira", '[{"id":"m:EUR","quantidade":3}]');
  aoMudarEmOutraAba({ key: "favoritos" });
  assert.deepEqual(p.carteira(), []);
  aoMudarEmOutraAba({ key: "carteira" });
  assert.deepEqual(p.carteira(), [{ id: "m:EUR", quantidade: 3 }]);
  guardado.clear();
  aoMudarEmOutraAba({ key: null }); // a outra aba limpou tudo
  assert.deepEqual(p.carteira(), []);
});
