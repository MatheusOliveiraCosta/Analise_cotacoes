// Comparação entre a carteira de hoje e a meta que a pessoa definiu. Só conta: não diz o que comprar nem vender.
import { textoDaPorcentagem, TIPOS } from "./metas.js";

/**
 * Para cada tipo com ativo ou com meta: a parte dele hoje, a meta e a distância entre as duas, em pontos.
 * De 40% para 62,5% são 22,5 pontos, positivos quando está acima da meta e negativos quando está abaixo.
 * Cada ativo chega como { a, valor }, com o valor em reais. Se faltar um valor devolve null: sem o total, toda parte seria inventada.
 */
export function calcularDesvios(ativos, metas) {
  if (!ativos.every((x) => x.valor != null && TIPOS.includes(x.a.cat))) return null;
  const total = ativos.reduce((s, x) => s + x.valor, 0);
  if (!(total > 0)) return null;
  return TIPOS.map((tipo) => {
    const valor = ativos.filter((x) => x.a.cat === tipo).reduce((s, x) => s + x.valor, 0);
    const meta = metas[tipo] ?? 0;
    // Em centésimos, que são números inteiros, para o desvio bater com a subtração do que está na tela
    const centesimos = Math.round((valor / total) * 100_00);
    return { tipo, valor, atual: centesimos / 100, meta, valorDaMeta: (total * meta) / 100, desvio: (centesimos - Math.round(meta * 100)) / 100 };
  }).filter((x) => x.valor > 0 || x.meta > 0);
}

/** "22,5 pontos acima da meta" */
export function textoDoDesvio(desvio) {
  if (desvio === 0) return "Na meta";
  const pontos = Math.abs(desvio);
  return `${textoDaPorcentagem(pontos)} ${pontos < 2 ? "ponto" : "pontos"} ${desvio > 0 ? "acima" : "abaixo"} da meta`;
}
