// Contas da página Minha carteira. Funções puras: não guardam nem enviam nada.

/**
 * Quanto vale um ativo da carteira: quantidade × preço.
 * Devolve null se faltar um dos dois: "não sei o valor" é diferente de "vale zero".
 */
export function valorDoAtivo(quantidade, preco) {
  if (!Number.isFinite(quantidade) || quantidade < 0) return null;
  if (!Number.isFinite(preco) || preco <= 0) return null;
  return quantidade * preco;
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

const ID = /^[cmbf]:./; // cripto, moeda, bolsa ou fundo, como em dados.js

/** Quantidade que faz sentido guardar. Zero fica de fora: é o mesmo que não ter o ativo. */
export const quantidadeValida = (q) => Number.isFinite(q) && q > 0;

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
