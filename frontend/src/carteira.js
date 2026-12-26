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
