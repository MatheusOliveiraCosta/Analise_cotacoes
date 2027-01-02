// A carteira em um arquivo JSON, para guardar uma cópia ou levar para outro aparelho.
// Funções puras: quem baixa, abre e guarda é a tela. O arquivo não passa por nenhum servidor.
import { limparItens } from "./carteira.js";
import { limparMetas } from "./metas.js";

const SITE = "CoinView";
const VERSAO = 1; // aumenta se o formato mudar, para um arquivo antigo não ser lido errado

/** O texto do arquivo. Vai com linhas separadas para a pessoa conseguir abrir e ler. */
export const montarArquivo = (itens, metas) => JSON.stringify({ site: SITE, versao: VERSAO, carteira: itens, metas }, null, 2);

/**
 * Confere o texto de um arquivo que a pessoa escolheu. Devolve { itens, metas } ou { erro }, com o motivo para mostrar na tela.
 * Um problema recusa o arquivo inteiro: importar só uma parte faria ativos sumirem sem a pessoa perceber.
 */
export function lerArquivo(texto) {
  let dados;
  try { dados = JSON.parse(texto); } catch { dados = null; }
  if (dados?.site !== SITE || !Array.isArray(dados.carteira)) return { erro: "Este arquivo não é uma carteira exportada do CoinView." };
  if (dados.versao !== VERSAO) return { erro: "Este arquivo foi feito por outra versão do CoinView, que esta página não sabe ler." };

  const itens = limparItens(dados.carteira);
  if (itens.length !== dados.carteira.length) return { erro: "O arquivo tem um ativo repetido ou com a quantidade errada." };
  const metas = limparMetas(dados.metas);
  if (dados.metas != null && !metas) return { erro: "As metas do arquivo estão erradas ou não somam 100%." };
  if (!itens.length && !metas) return { erro: "Este arquivo está vazio: não tem ativos nem metas." };
  return { itens, metas };
}

/** "carteira-coinview-2027-01-02.json", com a data do aparelho. */
export function nomeDoArquivo(data) {
  const dois = (n) => String(n).padStart(2, "0");
  return `carteira-coinview-${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}.json`;
}
