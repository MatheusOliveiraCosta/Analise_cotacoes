// O que a pessoa tem na carteira: [{ id, quantidade }]. Fica só neste navegador, sem cadastro, e nunca é enviado.
// O preço não é guardado: ele muda, e um preço velho daria um total errado.
import { useSyncExternalStore } from "react";
import { limparItens, quantidadeValida } from "./carteira.js";

const CHAVE = "carteira";
const ouvintes = new Set();

function ler() {
  try { return limparItens(JSON.parse(localStorage.getItem(CHAVE))); } catch { return []; }
}
let itens = ler();
const avisar = () => ouvintes.forEach((f) => f());

// Mudou em outra aba do navegador
addEventListener("storage", (e) => { if (e.key === CHAVE || e.key === null) { itens = ler(); avisar(); } });

/** Troca a lista e devolve se ela ficou guardada. Na navegação privada pode não ficar: aí vale até fechar. */
function trocar(novos) {
  itens = novos;
  let guardou = true;
  try {
    if (itens.length) localStorage.setItem(CHAVE, JSON.stringify(itens));
    else localStorage.removeItem(CHAVE);
  } catch { guardou = false; }
  avisar();
  return guardou;
}

export const carteira = () => itens;

/** Acrescenta o ativo ou, se ele já está na carteira, troca a quantidade. Quantidade inválida não muda nada. */
export function guardarAtivo(id, quantidade) {
  if (!quantidadeValida(quantidade)) return false;
  const novo = { id, quantidade };
  return trocar(itens.some((x) => x.id === id) ? itens.map((x) => (x.id === id ? novo : x)) : [...itens, novo]);
}
export const removerAtivo = (id) => trocar(itens.filter((x) => x.id !== id));
export const apagarCarteira = () => trocar([]);

export const useCarteira = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, carteira);
