import assert from "node:assert/strict";
import { test } from "node:test";
import { buscar } from "./busca.js";

const ATIVOS = [
  { cod: "WBTC", nome: "Wrapped Bitcoin" },
  { cod: "BCH", nome: "Bitcoin Cash" },
  { cod: "BTC", nome: "Bitcoin" },
  { cod: "11.111.111/0001-91", nome: "Beta Ações", cnpj: "11111111000191" },
];
const codigos = (termo) => buscar(ATIVOS, termo).map((a) => a.cod);

test("o nome ou código igual vem primeiro, depois o que começa com o termo", () => {
  assert.deepEqual(codigos("bitcoin"), ["BTC", "BCH", "WBTC"]);
  assert.deepEqual(codigos("btc"), ["BTC", "WBTC"]);
});

test("acha sem acento e pelo CNPJ, com ou sem pontos", () => {
  for (const termo of ["beta acoes", "11111111000191", "11.111.111/0001-91"]) assert.deepEqual(codigos(termo), ["11.111.111/0001-91"]);
  assert.deepEqual(codigos("zzz"), []);
});
