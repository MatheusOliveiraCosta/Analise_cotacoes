// Metas da carteira: quanto a pessoa quer ter em cada tipo de investimento, como { CRIPTO: 40, FII: 60 }.
// Funções puras. Quem escolhe os números é a pessoa: aqui só se confere se eles somam 100%.

/** Os tipos de investimento, com os mesmos códigos das abas do site (categorias.js). Memecoin conta como criptomoeda. */
export const TIPOS = ["CRIPTO", "MOEDA", "FII", "ETF", "OUTRO", "FUNDO"];

/** Uma porcentagem de 0 a 100, com até duas casas. */
const valida = (v) => Number.isFinite(v) && v >= 0 && v <= 100 && Number(v.toFixed(2)) === v;

/**
 * Lê a porcentagem que a pessoa escreveu: "40", "33,3", "33.3" ou "40%". Em branco é zero.
 * O que não dá para entender vira null, para a tela avisar em vez de adivinhar.
 */
export function lerPorcentagem(texto) {
  const t = texto.replace(/%\s*$/, "").trim();
  if (!t) return texto.trim() ? null : 0;
  if (!/^\d+([.,]\d{1,2})?$/.test(t)) return null;
  const v = Number(t.replace(",", "."));
  return valida(v) ? v : null;
}

/**
 * Quanto falta para as metas somarem 100. Zero é a soma certa, e negativo quer dizer que passou.
 * Soma em centésimos, que são números inteiros: com casas decimais, 0,1 + 0,2 não dá exatamente 0,3 no JavaScript.
 */
export function faltaPara100(metas) {
  const centesimos = Object.values(metas).reduce((s, v) => s + Math.round(v * 100), 0);
  return (100_00 - centesimos) / 100;
}

/**
 * Confere metas que vão ser guardadas ou que vieram do navegador, e tira os tipos zerados.
 * Se algo estiver errado, recusa tudo com null: consertar só uma parte criaria uma meta que a pessoa não escolheu.
 */
export function limparMetas(dados) {
  if (dados === null || typeof dados !== "object") return null;
  if (!Object.entries(dados).every(([tipo, v]) => TIPOS.includes(tipo) && valida(v))) return null;
  if (faltaPara100(dados) !== 0) return null;
  return Object.fromEntries(TIPOS.filter((t) => dados[t] > 0).map((t) => [t, dados[t]]));
}

/** "33,3", sem zeros sobrando. */
export const textoDaPorcentagem = (v) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
