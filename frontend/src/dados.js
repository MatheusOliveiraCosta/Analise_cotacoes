// De onde vêm os dados: com VITE_API_URL, da API FastAPI (desenvolvimento);
// sem ela, dos arquivos prontos de public/dados, gerados todo dia útil pelo GitHub Actions.
const API = import.meta.env.VITE_API_URL;

async function ler(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

const cache = new Map();
function arquivo(nome) {
  if (!cache.has(nome)) {
    const pedido = ler(`${import.meta.env.BASE_URL}dados/${nome}.json`);
    pedido.catch(() => cache.delete(nome)); // permite tentar de novo
    cache.set(nome, pedido);
  }
  return cache.get(nome);
}

export async function lerAtivos() {
  if (API) return { ativos: await ler(`${API}/api/ativos`), atualizado_em: null };
  return arquivo("ativos");
}

export async function lerSerie(ticker, intervalo) {
  if (API) return (await ler(`${API}/api/ativos/${ticker}/serie?intervalo=${intervalo}`)).serie;
  return (await arquivo(ticker)).series[intervalo];
}

export async function lerAnalise(ticker) {
  if (API) return ler(`${API}/api/ativos/${ticker}/analise`);
  return (await arquivo(ticker)).analise;
}
