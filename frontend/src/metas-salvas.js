// As metas que a pessoa definiu, como { CRIPTO: 40, FII: 60 }, ou null enquanto ela não definiu nenhuma.
import { criarGuardado } from "./guardado.js";
import { limparMetas } from "./metas.js";

const { atual, trocar, useAtual } = criarGuardado("metas", limparMetas);

export const metas = atual;
export const useMetas = useAtual;

/** Guarda as metas no lugar das anteriores. Se elas não somam 100%, não muda nada. */
export function guardarMetas(novas) {
  const limpas = limparMetas(novas);
  return limpas ? trocar(limpas) : false;
}
export const apagarMetas = () => trocar(null);
