// npm test: os cálculos do navegador têm que dar o mesmo que indicadores.py
import assert from "node:assert/strict";
import { test } from "node:test";
import { calcular, sinal } from "./indicadores.js";

// Valores calculados por indicadores.calcular com esta mesma série
const PYTHON = {"ma20": 124.39, "ma50": 117.88, "rsi": 53.1, "vol_z": 0.86, "sinal": "NEUTRO"};
const serie = Array.from({ length: 80 }, (_, i) => ({ close: 100 + 8 * Math.sin(i / 5) + i * 0.3, volume: 1000 + ((i * 37) % 11) * 50 }));

test("mesmos números do Python", () => {
  const r = calcular(serie);
  assert.equal(+r.ma20.toFixed(2), PYTHON.ma20);
  assert.equal(+r.ma50.toFixed(2), PYTHON.ma50);
  assert.equal(+r.rsi.toFixed(1), PYTHON.rsi);
  assert.equal(+r.volZ.toFixed(2), PYTHON.vol_z);
  assert.equal(r.sinal, PYTHON.sinal);
});

test("sem histórico ou com preço parado, não inventa tendência", () => {
  assert.equal(calcular(serie.slice(0, 10)), null);
  const parado = calcular(serie.map((p) => ({ ...p, close: 5 })));
  assert.equal(parado.rsi, null);
  assert.equal(parado.sinal, "NEUTRO");
  assert.equal(sinal(10, 9, 65), "ALTA");
  assert.equal(sinal(8, 9, 35), "QUEDA");
});
