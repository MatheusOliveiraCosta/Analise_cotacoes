// Contas da página Minha carteira. Funções puras: não guardam nem enviam nada.
import { num } from "./formato.js";

const positivo = (v) => Number.isFinite(v) && v > 0;

/**
 * Quanto vale um ativo da carteira: quantidade × preço.
 * Devolve null se faltar um dos dois: "não sei o valor" é diferente de "vale zero".
 */
export function valorDoAtivo(quantidade, preco) {
  if (!Number.isFinite(quantidade) || quantidade < 0) return null;
  if (!positivo(preco)) return null;
  return quantidade * preco;
}

/**
 * O preço em reais. Criptomoedas têm preço em dólar, então são multiplicadas pela cotação dele.
 * Sem preço, sem cotação ou em outra moeda devolve null, para não somar dólar como se fosse real.
 */
export function emReais(preco, moeda, dolar) {
  const cotacao = { BRL: 1, USD: dolar }[moeda];
  return positivo(preco) && positivo(cotacao) ? preco * cotacao : null;
}

/**
 * Acrescenta a cada ativo o valor e a parte dele no total, em %.
 * O preço já deve vir em reais: somar dólar com real daria um total errado.
 * Se faltar o valor de algum ativo, o total e as partes ficam null, porque qualquer número ali seria inventado.
 */
export function calcularCarteira(itens) {
  const ativos = itens.map((x) => ({ ...x, valor: valorDoAtivo(x.quantidade, x.precoEmReais) }));
  const total = ativos.some((a) => a.valor == null) ? null : ativos.reduce((s, a) => s + a.valor, 0);
  return { total, ativos: ativos.map((a) => ({ ...a, parte: total > 0 ? (a.valor / total) * 100 : null })) };
}

/** Soma só os valores conhecidos. Não é o total da carteira: a tela precisa dizer o que ficou de fora. */
export function somaConhecida(ativos) {
  const valores = ativos.map((a) => a.valor).filter((v) => v != null);
  return valores.length ? valores.reduce((s, v) => s + v, 0) : null;
}

/** "25,0%". Uma parte pequena não vira "0,0%", que daria a entender que o ativo não vale nada. */
export const textoDaParte = (parte) => (parte < 0.1 ? "menos de 0,1%" : `${num(parte, 1)}%`);

const ID = /^[cmbf]:./; // cripto, moeda, bolsa ou fundo, como em dados.js

/** Quantidade que faz sentido guardar. Zero fica de fora: é o mesmo que não ter o ativo. */
export const quantidadeValida = positivo;

/**
 * Aproveita só o que é um ativo de verdade em dados que vieram de fora do código, como os do navegador.
 * Eles podem ter sido editados à mão ou gravados por uma versão antiga do site.
 */
export function limparItens(dados) {
  if (!Array.isArray(dados)) return [];
  const porId = new Map();
  for (const x of dados) {
    if (typeof x?.id !== "string" || !ID.test(x.id) || !quantidadeValida(x.quantidade) || porId.has(x.id)) continue;
    porId.set(x.id, { id: x.id, quantidade: x.quantidade });
  }
  return [...porId.values()];
}

/**
 * Lê a quantidade que a pessoa escreveu: "1.500,25", "0,5" e também "0.5", comum em aplicativos de cripto.
 * Ponto seguido de três números é milhar ("1.500" é mil e quinhentos), menos quando começa com zero ("0.015").
 * Na dúvida devolve null: uma quantidade adivinhada daria um valor errado.
 */
export function lerQuantidade(texto) {
  const t = texto.trim();
  let numero = null;
  if (/^([1-9]\d{0,2}(\.\d{3})+|\d*)(,\d*)?$/.test(t)) numero = t.replaceAll(".", "").replace(",", ".");
  else if (/^\d*\.\d*$/.test(t)) numero = t;
  const q = parseFloat(numero);
  return quantidadeValida(q) ? q : null;
}

/** A quantidade do jeito brasileiro, com todas as casas: 0,00000001 bitcoin não pode virar zero. */
export const textoDaQuantidade = (q) => q.toLocaleString("pt-BR", { maximumFractionDigits: 20 });
