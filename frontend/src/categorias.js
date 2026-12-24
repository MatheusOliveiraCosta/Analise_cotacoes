// As abas do site: quem entra em cada uma e o que a tabela mostra.
import { agora } from "./vivo.js";

const DESTAQUES = ["c:bitcoin", "c:ethereum", "c:solana", "c:dogecoin", "c:pepe", "m:USD", "m:EUR", "m:ARS", "m:XAU",
  "b:MXRF11", "b:HGLG11", "b:KNIP11", "b:BOVA11", "b:IVVB11"];

export const ABAS = {
  FAVORITOS: { nome: "Favoritos", texto: "Os ativos que você marcou com a estrela. Ficam salvos só neste navegador." },
  DESTAQUES: {
    nome: "Destaques", texto: "Um pouco de cada mercado. Escolha um ativo para ver o histórico e a explicação.",
    filtro: (a) => DESTAQUES.includes(a.id), ordem: (a, b) => DESTAQUES.indexOf(a.id) - DESTAQUES.indexOf(b.id),
  },
  CRIPTO: {
    nome: "Criptomoedas", texto: "Moedas digitais, como o Bitcoin. Preços em dólar, que mudam a qualquer hora e oscilam bastante.",
    filtro: (a) => a.cat === "CRIPTO", grafico: "7 dias", tamanho: "Valor de mercado",
  },
  MEME: {
    nome: "Memecoins", texto: "Criptomoedas criadas a partir de piadas da internet. São das mais arriscadas: podem perder quase todo o valor em dias.",
    filtro: (a) => a.meme, grafico: "7 dias", tamanho: "Valor de mercado",
  },
  MOEDA: {
    nome: "Moedas", texto: "Quanto custa, em reais, a moeda de cada país. Inclui ouro e prata.",
    filtro: (a) => a.cat === "MOEDA", grafico: "30 dias",
  },
  FII: {
    nome: "Fundos imobiliários", texto: "Fundos que investem em imóveis ou títulos do setor e costumam pagar renda todo mês.",
    filtro: (a) => a.cat === "FII", grafico: "30 dias", tamanho: "Negociado no dia",
  },
  ETF: {
    nome: "ETFs", texto: "Fundos vendidos na bolsa que copiam um índice, como o Ibovespa ou o S&P 500.",
    filtro: (a) => a.cat === "ETF", grafico: "30 dias", tamanho: "Negociado no dia",
  },
  OUTRO: {
    nome: "Fiagros e infraestrutura", texto: "Fundos da bolsa que financiam o agronegócio e obras como estradas e energia.",
    filtro: (a) => a.cat === "OUTRO", grafico: "30 dias", tamanho: "Negociado no dia",
  },
  FUNDO: {
    nome: "Fundos de investimento", texto: "Fundos oferecidos por bancos e corretoras, com dados oficiais da CVM. Começa pelos que têm mais investidores.",
    filtro: (a) => a.cat === "FUNDO", tamanho: "Patrimônio", fundos: true,
  },
};

const VOLUME_MINIMO = 200_000; // com poucos negócios, um único pedido mexe o preço

/** Ativos com negócio suficiente para a variação do dia significar alguma coisa. */
export function negociados(ativos) {
  const cripto = ativos.filter((a) => a.cat === "CRIPTO").slice(0, 100);
  const memes = ativos.filter((a) => a.meme).slice(0, 50);
  const bolsa = ativos.filter((a) => a.tipo === "bolsa" && a.tam >= VOLUME_MINIMO && Math.abs(agora(a).dia) < 30);
  return {
    Criptomoedas: cripto,
    Memecoins: memes,
    Moedas: ativos.filter((a) => a.cat === "MOEDA"),
    "Fundos imobiliários": bolsa.filter((a) => a.cat === "FII"),
    ETFs: bolsa.filter((a) => a.cat === "ETF"),
  };
}
