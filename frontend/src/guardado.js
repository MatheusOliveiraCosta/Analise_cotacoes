// Um dado que fica só neste navegador, sem cadastro, e nunca é enviado. Usado pela carteira e pelas metas.
import { useSyncExternalStore } from "react";

/**
 * Cria o lugar onde o dado fica, com o nome "chave" no localStorage.
 * "limpar" confere o que foi lido, que pode ter sido editado à mão, e devolve o valor vazio quando nada serve.
 */
export function criarGuardado(chave, limpar) {
  const vazio = JSON.stringify(limpar(null));
  const ouvintes = new Set();
  const avisar = () => ouvintes.forEach((f) => f());

  function ler() {
    try { return limpar(JSON.parse(localStorage.getItem(chave))); } catch { return limpar(null); }
  }
  let valor = ler();
  const atual = () => valor;

  // Mudou em outra aba do navegador
  addEventListener("storage", (e) => { if (e.key === chave || e.key === null) { valor = ler(); avisar(); } });

  /** Troca o valor e devolve se ele ficou guardado. Na navegação privada pode não ficar: aí vale até fechar. */
  function trocar(novo) {
    valor = novo;
    let guardou = true;
    try {
      const texto = JSON.stringify(valor);
      if (texto === vazio) localStorage.removeItem(chave);
      else localStorage.setItem(chave, texto);
    } catch { guardou = false; }
    avisar();
    return guardou;
  }
  const useAtual = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, atual);
  return { atual, trocar, useAtual };
}
