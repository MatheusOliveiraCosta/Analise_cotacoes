// Ativos marcados com estrela. Ficam só neste navegador, sem cadastro.
import { useSyncExternalStore } from "react";

const CHAVE = "favoritos";
const ouvintes = new Set();

function ler() {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE));
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch { return []; }
}
let ids = ler();
const avisar = () => ouvintes.forEach((f) => f());

// Mudou em outra aba do navegador
addEventListener("storage", (e) => { if (e.key === CHAVE || e.key === null) { ids = ler(); avisar(); } });

export const favoritos = () => ids;
export function alternarFavorito(id) {
  ids = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
  try { localStorage.setItem(CHAVE, JSON.stringify(ids)); } catch { /* navegação privada: vale até fechar */ }
  avisar();
}
export const useFavoritos = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, favoritos);
