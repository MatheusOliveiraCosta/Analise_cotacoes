// Os mesmos cálculos de indicadores.py, para rodar no navegador com qualquer ativo.
const media = (v) => v.reduce((s, x) => s + x, 0) / v.length;

function rsi(closes, n = 14) {
  let alta = 0, queda = 0;
  for (let i = 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    const g = Math.max(d, 0), p = Math.max(-d, 0);
    if (i === 1) { alta = g; queda = p; } else {
      alta += (g - alta) / n;
      queda += (p - queda) / n;
    }
  }
  if (!alta && !queda) return null; // preço parado
  return 100 - 100 / (1 + alta / queda);
}

export function sinal(preco, ma20, forca) {
  if (forca == null || ma20 == null) return "NEUTRO";
  if (forca >= 60 && preco > ma20) return "ALTA";
  if (forca <= 40 && preco < ma20) return "QUEDA";
  return "NEUTRO";
}

/** Recebe só dias fechados: o dia em andamento distorce o volume e a força. */
export function calcular(serie) {
  const c = serie.map((p) => p.close), v = serie.slice(-20).map((p) => p.volume);
  if (c.length < 21) return null;
  const ma20 = media(c.slice(-20)), forca = rsi(c), mv = media(v);
  const desvio = Math.sqrt(v.reduce((s, x) => s + (x - mv) ** 2, 0) / (v.length - 1));
  return {
    ma20,
    ma50: c.length >= 50 ? media(c.slice(-50)) : null,
    rsi: forca,
    volZ: desvio ? (v.at(-1) - mv) / desvio : null,
    sinal: sinal(c.at(-1), ma20, forca),
  };
}

export function diasFechados(a, serie) {
  if (a.tipo !== "cripto" && a.tipo !== "moeda") return serie;
  const hoje = new Date().toISOString().slice(0, 10);
  return serie.filter((p) => p.t < hoje);
}
