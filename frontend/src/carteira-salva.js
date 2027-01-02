// O que a pessoa tem na carteira: [{ id, quantidade }]. Fica só neste navegador, sem cadastro, e nunca é enviado.
// O preço não é guardado: ele muda, e um preço velho daria um total errado.
import { limparItens, quantidadeValida } from "./carteira.js";
import { criarGuardado } from "./guardado.js";

const { atual, trocar, useAtual } = criarGuardado("carteira", limparItens);

export const carteira = atual;
export const useCarteira = useAtual;

/** Acrescenta o ativo ou, se ele já está na carteira, troca a quantidade. Quantidade inválida não muda nada. */
export function guardarAtivo(id, quantidade) {
  if (!quantidadeValida(quantidade)) return false;
  const itens = atual(), novo = { id, quantidade };
  return trocar(itens.some((x) => x.id === id) ? itens.map((x) => (x.id === id ? novo : x)) : [...itens, novo]);
}
export const removerAtivo = (id) => trocar(atual().filter((x) => x.id !== id));
export const apagarCarteira = () => trocar([]);
/** Põe uma lista inteira no lugar da atual, como ao importar um arquivo. */
export const trocarCarteira = (itens) => trocar(limparItens(itens));
