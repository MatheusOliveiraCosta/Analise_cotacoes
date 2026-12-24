export const SINAIS = {
  ALTA: { lado: 1, texto: "Tendência de alta" },
  QUEDA: { lado: -1, texto: "Tendência de queda" },
  NEUTRO: { lado: 0, texto: "Sem tendência clara" },
};

/** Memecoins custam frações de centavo: abaixo de 1, mostra algarismos que dizem algo. */
export function moeda(v, m) {
  if (v == null) return "—";
  const casas = Math.abs(v) < 1 && v !== 0 ? { minimumFractionDigits: 2, maximumSignificantDigits: 4 } : {};
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: m, ...casas }).format(v);
}
export const curto = (v, m) =>
  v == null ? "—" : new Intl.NumberFormat("pt-BR", { style: "currency", currency: m, notation: "compact", maximumFractionDigits: 1 }).format(v);
export const num = (v, d = 2) =>
  v == null ? "—" : v.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
export const pct = (v) => (v == null ? "—" : `${v > 0 ? "+" : ""}${num(v)}%`);

/** Aceita a data de um pregão ("2026-12-23", que lida como UTC viraria o dia anterior) ou um instante. */
export const dataBR = (t) => new Date(typeof t === "string" && t.length === 10 ? `${t}T00:00:00` : t).toLocaleDateString("pt-BR");
export const dataHora = (t) =>
  new Date(t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", " às");
export const quando = (t) => (typeof t === "string" ? dataBR(t) : dataHora(t));

export function corDe(v) {
  if (v > 0) return "text-alta";
  if (v < 0) return "text-queda";
  return "text-texto-2";
}

export const variacao = (serie) =>
  serie?.length > 1 ? (serie.at(-1).close / serie[0].close - 1) * 100 : null;

// Busca sem diferenciar acentos nem maiúsculas: "logistica" acha "Logística"
export const simplificar = (s) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
