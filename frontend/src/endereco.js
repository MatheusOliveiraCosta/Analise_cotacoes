// Cada ativo tem um endereço próprio: #/cripto/bitcoin, #/moeda/usd, #/bolsa/mxrf11, #/fundo/26199519000134
const TIPOS = { cripto: "c", moeda: "m", bolsa: "b", fundo: "f" };

export function hashDe(a) {
  const codigo = a.id.slice(2);
  return `#/${a.tipo}/${encodeURIComponent(a.tipo === "moeda" || a.tipo === "bolsa" ? codigo.toLowerCase() : codigo)}`;
}

/** O id do ativo no endereço, ou null se ele não apontar para nenhum. */
export function idDoHash(hash) {
  const [, tipo, codigo] = hash.match(/^#\/(\w+)\/([^/]+)$/) ?? [];
  if (!TIPOS[tipo]) return null;
  try {
    const c = decodeURIComponent(codigo);
    return `${TIPOS[tipo]}:${tipo === "moeda" || tipo === "bolsa" ? c.toUpperCase() : c}`;
  } catch { return null; }
}
