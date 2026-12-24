import { moeda, num } from "./formato.js";
import { Simbolo, Variacao } from "./pecas.jsx";

// Só afirma um lado quando a maioria dos ativos aponta para ele.
function climaDoMercado(alta, queda, total) {
  if (alta > total / 2) return "Mercado otimista";
  if (queda > total / 2) return "Mercado cauteloso";
  return "Mercado misto";
}

function Cartao({ titulo, children }) {
  return (
    <section className="border border-linha bg-painel rounded-2xl p-5 flex flex-col gap-4 min-w-0 w-[86%] flex-none snap-start sm:w-auto">
      <h2 className="text-sm font-semibold">{titulo}</h2>
      {children}
    </section>
  );
}

function Lista({ itens, vazio, onSel }) {
  if (!itens.length) return <p className="text-sm text-texto-2">{vazio}</p>;
  return (
    <ul className="flex flex-col gap-1">
      {itens.map((a) => (
        <li key={a.ticker}>
          <button type="button" onClick={() => onSel(a.ticker)} aria-label={`Ver ${a.nome}`}
            className="w-full grid grid-cols-[2rem_1fr_auto_4.5rem] items-center gap-3 py-1 rounded-md text-sm text-left hover:bg-campo">
            <Simbolo a={a} />
            <span className="font-semibold truncate">{a.ticker.replace(/-USD|\.SA/, "")}</span>
            <span className="tabular-nums text-texto-2">{moeda(a.preco, a.moeda)}</span>
            <Variacao v={a.var_pct} className="text-right" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function Rumo({ alta, neutro, queda }) {
  const partes = [["Subindo", alta, "bg-alta"], ["Indefinido", neutro, "bg-texto-3/60"], ["Caindo", queda, "bg-queda"]];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-1 h-2.5" aria-hidden="true">
        {partes.map(([n, q, c]) => q > 0 && <span key={n} className={`rounded-sm ${c}`} style={{ flexGrow: q }} />)}
      </div>
      <dl className="flex flex-col gap-2 text-sm">
        {partes.map(([n, q, c]) => (
          <div key={n} className="flex items-center gap-2">
            <span aria-hidden="true" className={`w-2 h-2 rounded-full ${c}`} />
            <dt className="flex-1 text-texto-2">{n}</dt>
            <dd className="font-semibold tabular-nums">{q} {q === 1 ? "ativo" : "ativos"}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Forca({ ativos }) {
  const ord = ativos.filter((a) => a.rsi != null).sort((a, b) => a.rsi - b.rsi);
  if (!ord.length) return <p className="text-sm text-texto-2">Sem dados suficientes.</p>;
  const extremos = [["Mais fraco", ord[0]], ["Mais forte", ord.at(-1)]];
  return (
    <div className="flex flex-col gap-3">
      <div aria-hidden="true">
        <div className="relative h-2.5 flex gap-1">
          <span className="w-[30%] rounded-sm bg-queda/40" /><span className="w-[40%] rounded-sm bg-campo" /><span className="w-[30%] rounded-sm bg-alta/40" />
          {ord.map((a) => <span key={a.ticker} className="absolute -top-1 w-[3px] h-[18px] -ml-px rounded-full bg-texto" style={{ left: `${a.rsi}%` }} />)}
        </div>
        <div className="flex mt-2 text-xs text-texto-3"><span className="w-[30%]">Fraco</span><span className="w-[40%] text-center">Normal</span><span className="w-[30%] text-right">Forte demais</span></div>
      </div>
      <dl className="flex flex-col gap-2 text-sm">
        {extremos.map(([n, a]) => (
          <div key={n} className="flex gap-2"><dt className="flex-1 text-texto-2">{n}</dt><dd className="font-semibold tabular-nums">{a.nome} {num(a.rsi, 0)}</dd></div>
        ))}
      </dl>
    </div>
  );
}

export function Resumo({ ativos, onSel }) {
  const ord = [...ativos].sort((a, b) => b.var_pct - a.var_pct);
  const subiram = ord.filter((a) => a.var_pct > 0);
  const cairam = ord.filter((a) => a.var_pct < 0).reverse();
  const alta = ativos.filter((a) => a.sinal === "ALTA").length;
  const queda = ativos.filter((a) => a.sinal === "QUEDA").length;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">{climaDoMercado(alta, queda, ativos.length)}</h1>
        <p className="mt-2 text-texto-2">
          No último dia, {subiram.length} de {ativos.length} ativos subiram e {cairam.length} caíram.
        </p>
      </div>
      <div className="-mx-4 px-4 scroll-px-4 flex overflow-x-auto snap-x snap-mandatory gap-3 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 sm:overflow-visible xl:grid-cols-4 md:gap-5">
        <Cartao titulo="Maiores altas do dia"><Lista itens={subiram.slice(0, 3)} vazio="Nenhum ativo subiu." onSel={onSel} /></Cartao>
        <Cartao titulo="Maiores quedas do dia"><Lista itens={cairam.slice(0, 3)} vazio="Nenhum ativo caiu." onSel={onSel} /></Cartao>
        <Cartao titulo="Rumo nas últimas semanas"><Rumo alta={alta} queda={queda} neutro={ativos.length - alta - queda} /></Cartao>
        <Cartao titulo="Força dos preços (RSI)"><Forca ativos={ativos} /></Cartao>
      </div>
    </div>
  );
}
