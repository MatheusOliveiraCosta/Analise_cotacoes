import assert from "node:assert/strict";
import { test } from "node:test";
import { calcularCarteira, emReais, lerQuantidade, limparItens, somaConhecida, textoDaParte, textoDaQuantidade, valorDoAtivo } from "./carteira.js";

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

test("entende a quantidade escrita com vírgula, com ponto de milhar e com ponto no lugar da vírgula", () => {
  const casos = { 10: 10, "0,5": 0.5, "0.5": 0.5, "1.500": 1500, "1.500,25": 1500.25, "1.234.567": 1234567, "1.5": 1.5, "0.015": 0.015, "0,00000001": 1e-8, " 7 ": 7, ",5": 0.5 };
  for (const [texto, esperado] of Object.entries(casos)) assert.equal(lerQuantidade(texto), esperado, texto);
});

test("texto que não é uma quantidade maior que zero é recusado em vez de adivinhado", () => {
  for (const texto of ["", " ", "0", "0,00", "-1", "abc", "1,2,3", "1,500.25", "1.2.3", "12.34,5", ",", ".", "1e5", "9".repeat(400)]) assert.equal(lerQuantidade(texto), null, texto);
});

test("a quantidade guardada volta para o campo sem mudar de valor", () => {
  for (const q of [10, 0.5, 1500, 1234.567, 1e-8, 0.015, 1234567]) assert.equal(lerQuantidade(textoDaQuantidade(q)), q);
  assert.equal(textoDaQuantidade(1234567.5), "1.234.567,5");
  assert.equal(textoDaQuantidade(0.123456789012), "0,123456789012");
});

test("preço em dólar vira real pela cotação, e o que já está em real não muda", () => {
  assert.equal(emReais(100, "USD", 5.5), 550);
  assert.equal(emReais(9.5, "BRL", 5.5), 9.5);
  assert.equal(emReais(9.5, "BRL", null), 9.5);
});

test("sem preço, sem cotação do dólar ou em moeda desconhecida, não há preço em reais", () => {
  for (const dolar of [null, undefined, NaN, 0, -5]) assert.equal(emReais(100, "USD", dolar), null);
  for (const m of ["USD", "BRL"]) for (const preco of [null, undefined, NaN, 0]) assert.equal(emReais(preco, m, 5.5), null);
  for (const m of ["EUR", undefined]) assert.equal(emReais(100, m, 5.5), null);
});

test("a soma parcial junta só os valores conhecidos, e sem nenhum ela não existe", () => {
  assert.equal(somaConhecida([{ valor: 100 }, { valor: null }, { valor: 50 }]), 150);
  assert.equal(somaConhecida([{ valor: null }]), null);
  assert.equal(somaConhecida([]), null);
});

test("uma parte muito pequena não aparece como zero", () => {
  assert.equal(textoDaParte(25), "25,0%");
  assert.equal(textoDaParte(33.333), "33,3%");
  assert.equal(textoDaParte(0.1), "0,1%");
  assert.equal(textoDaParte(0.004), "menos de 0,1%");
});
