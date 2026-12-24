export const INTERVALOS = { "1M": "30 dias", "3M": "3 meses", "6M": "6 meses" };

export const SINAIS = {
  ALTA: { lado: 1, texto: "Tendência de alta", curto: "Subindo" },
  QUEDA: { lado: -1, texto: "Tendência de queda", curto: "Caindo" },
  NEUTRO: { lado: 0, texto: "Sem tendência clara", curto: "Indefinido" },
};
export const sinalDe = (a) => SINAIS[a.sinal] ?? SINAIS.NEUTRO;

export function moeda(v, m) {
  if (v == null) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: m }).format(v);
}
export const num = (v, d = 2) =>
  v == null ? "—" : v.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
export const pct = (v) => (v == null ? "—" : `${v > 0 ? "+" : ""}${num(v)}%`);

// "2026-12-23" sozinho seria lido como UTC e viraria o dia anterior no Brasil
export const dataBR = (iso) => new Date(iso.length === 10 ? `${iso}T00:00:00` : iso).toLocaleDateString("pt-BR");

export function corDe(v) {
  if (v > 0) return "text-alta";
  if (v < 0) return "text-queda";
  return "text-texto-2";
}

export const variacao = (serie) =>
  serie?.length > 1 ? (serie.at(-1).close / serie[0].close - 1) * 100 : null;

// Busca sem diferenciar acentos nem maiúsculas: "logistica" acha "Logística"
export const simplificar = (s) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
