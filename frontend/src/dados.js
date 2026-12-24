// As listas ficam na branch "dados" do repositório, atualizada pelo GitHub Actions.
// Se ela não responder, o site usa a cópia que foi junto com ele (public/dados).
const RAIZ = "https://raw.githubusercontent.com/MatheusOliveiraCosta/Analise_cotacoes/dados/";

async function ler(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}
export const lerExterno = ler;

const cache = new Map();
export function guardar(chave, buscar) {
  if (!cache.has(chave)) {
    const pedido = buscar();
    pedido.catch(() => cache.delete(chave)); // permite tentar de novo
    cache.set(chave, pedido);
  }
  return cache.get(chave);
}
const arquivo = (nome) => guardar(nome, () => ler(`${RAIZ}${nome}.json`));
const comReserva = (nome) => arquivo(nome).catch(() => ler(`${import.meta.env.BASE_URL}dados/${nome}.json`));

const CLASSES = { RF: "Renda fixa", AC: "Ações", MM: "Multimercado", CB: "Cambial", OU: "Outros" };

const cripto = (x) => ({
  id: `c:${x.i}`, tipo: "cripto", cat: "CRIPTO", meme: !!x.k, nome: x.n, cod: x.c, moeda: "USD",
  preco: x.p, dia: x.d, mes: x.m, tam: x.t, mini: x.g, par: x.b, gecko: x.i,
});
const moeda = (x) => ({
  id: `m:${x.i}`, tipo: "moeda", cat: "MOEDA", nome: x.n, cod: x.i, moeda: "BRL", preco: x.p, dia: x.d, mes: x.m, mini: x.g, aoVivo: !!x.v,
});
const bolsa = (x) => ({
  id: `b:${x.i}`, tipo: "bolsa", cat: x.k, nome: x.n, cod: x.i, moeda: "BRL", preco: x.p, dia: x.d, mes: x.m, tam: x.t, mini: x.g,
});
const fundo = ([cnpj, nome, classe, pl, cotistas, cota, dia, mes, ano]) => ({
  id: `f:${cnpj}`, tipo: "fundo", cat: "FUNDO", classe: CLASSES[classe], sigla: classe, nome,
  cod: cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5"), cnpj,
  moeda: "BRL", preco: cota, dia, mes, ano, tam: pl, cotistas,
});

/** Cripto, moedas e bolsa. Uma fonte fora do ar não derruba as outras. */
export async function lerListas() {
  const partes = [["cripto", cripto], ["moedas", moeda], ["b3", bolsa]];
  const r = await Promise.allSettled(partes.map(([nome]) => comReserva(nome)));
  if (r.every((x) => x.status === "rejected")) throw r[0].reason;
  const ativos = r.flatMap((x, i) => (x.status === "fulfilled" ? x.value.map(partes[i][1]) : []));
  const quando = await comReserva("meta").catch(() => ({}));
  return { ativos, quando };
}

/** Todos os fundos da CVM: arquivo grande, lido só quando alguém precisa dele. */
export const lerFundos = () =>
  guardar("fundos prontos", async () => {
    const d = await arquivo("fundos");
    return { dia: d.dia, fundos: d.fundos.map(fundo) };
  });

export const lerHistoricoBolsa = (cod) => arquivo(`b3/${cod}`);
export const lerHistoricoFundo = async (cnpj) => {
  const [grupo, { dia }] = await Promise.all([arquivo(`fundos/${cnpj.slice(6, 8)}`), lerFundos()]);
  return { dia, cotas: grupo[cnpj] ?? [] };
};

// Ativos que passam pelo pipeline em Python, onde a explicação pode vir da IA
const DESTAQUES = {
  "c:bitcoin": "BTC-USD", "c:ethereum": "ETH-USD", "c:solana": "SOL-USD",
  "b:MXRF11": "MXRF11.SA", "b:HGLG11": "HGLG11.SA", "b:KNIP11": "KNIP11.SA",
};
export async function lerTextoDaIA(id) {
  if (!DESTAQUES[id]) return null;
  const { analise } = await arquivo(`destaques/${DESTAQUES[id]}`);
  return analise?.fonte === "ia" ? analise : null;
}
