// Histórico de preços de cada tipo de ativo, buscado só quando alguém abre o detalhe.
import { guardar, lerExterno, lerHistoricoBolsa, lerHistoricoFundo } from "./dados.js";

export const PERIODOS = {
  "1D": { rotulo: "24 horas", frase: "Nas últimas 24 horas" },
  "7D": { rotulo: "7 dias", frase: "Nos últimos 7 dias", dias: 7 },
  "1M": { rotulo: "30 dias", frase: "Nos últimos 30 dias", dias: 30 },
  "3M": { rotulo: "3 meses", frase: "Nos últimos 3 meses", dias: 91 },
  "6M": { rotulo: "6 meses", frase: "Nos últimos 6 meses", dias: 182 },
  "1A": { rotulo: "12 meses", frase: "Nos últimos 12 meses", dias: 364 },
};
const DISPONIVEIS = {
  cripto: ["1D", "7D", "1M", "6M", "1A"],
  moeda: ["1M", "3M", "6M", "1A"],
  bolsa: ["1M", "3M", "6M"],
  fundo: ["3M", "6M", "1A"],
};
export const periodosDe = (a) => DISPONIVEIS[a.tipo];
export const periodoInicial = (a) => (a.tipo === "fundo" ? "1A" : "1M");

const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const velas = (par, intervalo, limite) =>
  lerExterno(`https://data-api.binance.vision/api/v3/klines?symbol=${par}&interval=${intervalo}&limit=${limite}`);
const gecko = (id, dias) =>
  lerExterno(`https://api.coingecko.com/api/v3/coins/${id}/market_chart?vs_currency=usd&days=${dias}`);

// t é a data ("2026-12-23") nas séries diárias e o instante em milissegundos nas de horas.
const BUSCAS = {
  async cripto(a) {
    if (a.par) return (await velas(a.par, "1d", 365)).map((v) => ({ t: iso(v[0]), close: +v[4], volume: +v[7] }));
    const d = await gecko(a.gecko, 365);
    const porDia = new Map(d.prices.map(([t, close], i) => [iso(t), { t: iso(t), close, volume: d.total_volumes[i]?.[1] ?? 0 }]));
    return [...porDia.values()];
  },
  async moeda(a) {
    const inicio = iso(Date.now() - 370 * 864e5);
    const d = await lerExterno(`https://api.frankfurter.dev/v2/rates?base=${a.cod}&quotes=BRL&from=${inicio}`);
    return d.map((x) => ({ t: x.date, close: x.rate, volume: 0 }));
  },
  bolsa: async (a) => (await lerHistoricoBolsa(a.cod)).map(([t, close, volume]) => ({ t, close, volume })),
  async fundo(a) {
    const { dia, cotas } = await lerHistoricoFundo(a.cnpj);
    const fim = Date.parse(dia);
    return cotas
      .map((close, i) => ({ t: iso(fim - (cotas.length - 1 - i) * 7 * 864e5), close, volume: 0 }))
      .filter((p) => p.close != null);
  },
};
export const lerDiario = (a) => guardar(`diario ${a.id}`, () => BUSCAS[a.tipo](a));

export async function lerPeriodo(a, periodo) {
  if (a.tipo === "cripto" && (periodo === "1D" || periodo === "7D")) {
    if (a.par) {
      const v = periodo === "1D" ? await velas(a.par, "15m", 96) : await velas(a.par, "1h", 168);
      return v.map((x) => ({ t: x[6], close: +x[4], volume: +x[7] }));
    }
    const d = await gecko(a.gecko, periodo === "1D" ? 1 : 7);
    return d.prices.map(([t, close], i) => ({ t, close, volume: d.total_volumes[i]?.[1] ?? 0 }));
  }
  const serie = await lerDiario(a);
  if (!serie.length) return serie;
  const corte = iso(Date.parse(serie.at(-1).t) - PERIODOS[periodo].dias * 864e5);
  return serie.filter((p) => p.t >= corte);
}
