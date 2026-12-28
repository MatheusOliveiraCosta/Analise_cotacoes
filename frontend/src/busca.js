import { simplificar } from "./formato.js";

const chaves = new WeakMap(); // o texto de busca de cada ativo, montado uma vez só
function chaveDe(a) {
  if (!chaves.has(a)) chaves.set(a, simplificar(`${a.cod} ${a.nome} ${a.cnpj ?? ""}`));
  return chaves.get(a);
}
/** Código igual primeiro, depois o que começa com o termo; o resto na ordem da lista. O termo já vem simplificado. */
export function buscar(ativos, termo) {
  const nota = (a) => (simplificar(a.cod) === termo || simplificar(a.nome) === termo ? 0 : chaveDe(a).startsWith(termo) || simplificar(a.nome).startsWith(termo) ? 1 : 2);
  return ativos.filter((a) => chaveDe(a).includes(termo)).map((a) => [nota(a), a]).sort((x, y) => x[0] - y[0]).map(([, a]) => a);
}
