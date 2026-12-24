import { useEffect, useReducer } from "react";
import { negociados } from "./categorias.js";
import { DiaVivo, PrecoVivo, Simbolo } from "./pecas.jsx";
import { agora } from "./vivo.js";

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
        <li key={a.id}>
          <button type="button" onClick={() => onSel(a)} aria-label={`Ver ${a.nome}`} title={a.nome}
            className="w-full grid grid-cols-[2rem_1fr_auto_4.75rem] items-center gap-2.5 py-1 rounded-md text-sm text-left hover:bg-campo">
            <Simbolo a={a} />
            <span className="font-semibold truncate">{a.cod}</span>
            <span className="tabular-nums text-texto-2"><PrecoVivo a={a} /></span>
            <DiaVivo a={a} className="text-right" />
          </button>
        </li>
      ))}
    </ul>
  );
}

const sobe = (a) => agora(a).dia > 0;
const cai = (a) => agora(a).dia < 0;

function SobeOuCai({ grupos }) {
  return (
    <dl className="flex flex-col gap-2.5 text-sm">
      {Object.entries(grupos).filter(([, l]) => l.length).map(([nome, lista]) => {
        const alta = lista.filter(sobe).length, queda = lista.filter(cai).length;
        const parte = Math.round((alta / lista.length) * 100);
        return (
          <div key={nome} className="grid grid-cols-[1fr_5.5rem_2.75rem] items-center gap-3">
            <dt className="text-texto-2 truncate">{nome}</dt>
            <dd aria-hidden="true" className="flex gap-0.5 h-2.5">
              {[[alta, "bg-alta"], [lista.length - alta - queda, "bg-texto-3/60"], [queda, "bg-queda"]].map(([q, c]) =>
                q > 0 && <span key={c} className={`rounded-sm ${c}`} style={{ flexGrow: q }} />)}
            </dd>
            <dd className="text-right font-semibold tabular-nums">{parte}%</dd>
          </div>
        );
      })}
    </dl>
  );
}

function clima(parte) {
  if (parte > 0.6) return "Mercado em alta";
  if (parte < 0.4) return "Mercado em queda";
  return "Mercado misto";
}

const PRINCIPAIS = ["m:USD", "m:EUR", "c:bitcoin"];

export function Resumo({ ativos, onSel }) {
  // Reordena a cada 5 segundos: a cada mudança de preço, as listas ficariam pulando.
  const [, atualizar] = useReducer((n) => n + 1, 0);
  useEffect(() => {
    const t = setInterval(atualizar, 5000);
    return () => clearInterval(t);
  }, []);

  const grupos = negociados(ativos);
  const todos = [...new Set(Object.values(grupos).flat())];
  const ord = todos.filter((a) => agora(a).dia != null).sort((a, b) => agora(b).dia - agora(a).dia);
  const altas = ord.filter(sobe), quedas = ord.filter(cai).reverse();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">{clima(altas.length / (ord.length || 1))}</h1>
        <p className="mt-2 text-texto-2">Dos {ord.length} ativos mais negociados, {altas.length} sobem hoje e {quedas.length} caem.</p>
      </div>
      <div className="-mx-4 px-4 scroll-px-4 flex overflow-x-auto snap-x snap-mandatory gap-3 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 sm:overflow-visible xl:grid-cols-4 md:gap-5">
        <Cartao titulo="Maiores altas"><Lista itens={altas.slice(0, 3)} vazio="Nenhum ativo sobe hoje." onSel={onSel} /></Cartao>
        <Cartao titulo="Maiores quedas"><Lista itens={quedas.slice(0, 3)} vazio="Nenhum ativo cai hoje." onSel={onSel} /></Cartao>
        <Cartao titulo="Dólar, euro e Bitcoin">
          <Lista itens={PRINCIPAIS.map((id) => ativos.find((a) => a.id === id)).filter(Boolean)} vazio="Sem dados agora." onSel={onSel} />
        </Cartao>
        <Cartao titulo="Quantos sobem hoje"><SobeOuCai grupos={grupos} /></Cartao>
      </div>
    </div>
  );
}
