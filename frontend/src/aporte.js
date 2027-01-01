// Simulador de aporte: como dividir um dinheiro novo para a carteira chegar mais perto da meta que a pessoa definiu.
// Só aritmética, sem vender nada e sem escolher ativos.
import { lerQuantidade } from "./carteira.js";
import { calcularDesvios } from "./desvio.js";

/** Lê um valor em reais: "1.500,50", "1500.50" ou "R$ 200". Com mais de duas casas devolve null, em vez de arredondar. */
export function lerDinheiro(texto) {
  const v = lerQuantidade(texto.replace(/^\s*R\$/, ""));
  return v != null && Number(v.toFixed(2)) === v && Number.isSafeInteger(Math.round(v * 100)) ? v : null;
}

/**
 * Divide o valor na proporção das partes. A conta é em centavos inteiros, para a soma dar exatamente o valor:
 * arredonda tudo para baixo e entrega os centavos que sobraram a quem perdeu mais no arredondamento.
 */
function dividir(valor, partes) {
  const centavos = Math.round(valor * 100);
  const soma = partes.reduce((s, p) => s + p, 0);
  const exatos = partes.map((p) => (centavos * p) / soma);
  const inteiros = exatos.map(Math.floor);
  const sobra = centavos - inteiros.reduce((s, c) => s + c, 0);
  const quemPerdeuMais = exatos.map((e, i) => [e - inteiros[i], i]).sort((a, b) => b[0] - a[0]);
  for (const [, i] of quemPerdeuMais.slice(0, sobra)) inteiros[i]++;
  return inteiros.map((c) => c / 100);
}

const distancia = (desvios) => desvios.reduce((s, x) => s + Math.abs(x.desvio), 0);

/**
 * Quanto cada tipo recebe do aporte e como fica a parte dele na carteira.
 * Primeiro soma o aporte ao total, depois vê quanto falta em cada tipo para a meta sobre esse total novo.
 * Quem já passou da meta não recebe nada. Devolve null quando não dá para comparar a carteira com a meta.
 */
export function simularAporte(ativos, metas, aporte) {
  const antes = calcularDesvios(ativos, metas);
  if (!antes || !(aporte > 0)) return null;
  const totalNovo = antes.reduce((s, x) => s + x.valor, aporte);
  const faltas = antes.map((x) => Math.max(0, (totalNovo * x.meta) / 100 - x.valor));
  if (!faltas.some((f) => f > 0)) return null; // aporte menor que a precisão da conta
  const recebe = dividir(aporte, faltas);
  const depois = calcularDesvios(antes.map((x, i) => ({ a: { cat: x.tipo }, valor: x.valor + recebe[i] })), metas);
  return {
    tipos: antes.map((x, i) => ({ tipo: x.tipo, recebe: recebe[i], antes: x.atual, depois: depois[i].atual, meta: x.meta })),
    situacao: distancia(depois) === 0 ? "igual" : distancia(depois) < distancia(antes) ? "perto" : "quase",
  };
}
