import assert from "node:assert/strict";
import { test } from "node:test";
import { hashDe, idDoHash } from "./endereco.js";

test("o endereço de cada tipo volta para o mesmo ativo", () => {
  for (const [tipo, id, hash] of [
    ["cripto", "c:bitcoin", "#/cripto/bitcoin"], ["moeda", "m:USD", "#/moeda/usd"], ["bolsa", "b:MXRF11", "#/bolsa/mxrf11"],
    ["fundo", "f:26199519000134", "#/fundo/26199519000134"], ["cripto", "c:币安人生", `#/cripto/${encodeURIComponent("币安人生")}`],
  ]) {
    assert.equal(hashDe({ tipo, id }), hash);
    assert.equal(idDoHash(hash), id);
  }
});

test("endereços que não são de ativo", () => {
  for (const h of ["", "#planejar", "#/outro/x", "#/cripto/", "#/cripto/%E0%A4%A"]) assert.equal(idDoHash(h), null);
});
