import { useState } from "react";
import { corDe, moeda, sinalDe, variacao } from "./formato.js";
import { MiniGrafico } from "./grafico.jsx";
import { Simbolo, Variacao } from "./pecas.jsx";

function Titulo({ chave, ordem, onOrdem, className = "", children }) {
  const ativa = ordem.chave === chave;
  return (
    <th scope="col" aria-sort={ativa ? (ordem.desc ? "descending" : "ascending") : undefined} className={`py-3 px-1.5 sm:px-2 font-medium whitespace-nowrap ${className}`}>
      <button type="button" onClick={() => onOrdem(chave)} className={`inline-flex items-center gap-1.5 hover:text-texto ${ativa ? "text-texto" : ""}`}>
        {children}
        <svg aria-hidden="true" viewBox="0 0 8 12" className="w-2 h-3" fill="currentColor">
          <path d="M4 0l3.5 4.500h-7z" opacity={ativa && !ordem.desc ? 1 : 0.35} /><path d="M4 12L.5 7.500h7z" opacity={ativa && ordem.desc ? 1 : 0.35} />
        </svg>
      </button>
    </th>
  );
}

export function Tabela({ itens, series, sel, onSel }) {
  const [ordem, setOrdem] = useState({ chave: null, desc: true });
  const mes = (a) => variacao(series[a.ticker]);
  const valor = { nome: (a) => a.nome, dia: (a) => a.var_pct, mes: (a) => mes(a) ?? -Infinity }[ordem.chave];
  const linhas = valor
    ? [...itens].sort((a, b) => {
        const va = valor(a), vb = valor(b);
        const c = typeof va === "string" ? va.localeCompare(vb, "pt-BR") : va - vb;
        return ordem.desc ? -c : c;
      })
    : itens;
  // Números começam do maior; nomes, do A.
  const ordenar = (chave) => setOrdem((o) => ({ chave, desc: o.chave === chave ? !o.desc : chave !== "nome" }));
  const t = { ordem, onOrdem: ordenar };

  return (
    <table className="w-full text-left text-sm">
      <thead className="text-texto-3 border-b border-linha">
        <tr>
          <Titulo chave="nome" {...t}>Nome</Titulo>
          <th scope="col" className="py-3 px-1.5 sm:px-2 font-medium text-right">Preço</th>
          <Titulo chave="dia" {...t} className="text-right">No dia</Titulo>
          <Titulo chave="mes" {...t} className="text-right hidden sm:table-cell">30 dias</Titulo>
          <th scope="col" className="py-3 px-1.5 sm:px-2 pl-6 font-medium hidden md:table-cell">Gráfico de 30 dias</th>
          <th scope="col" className="py-3 px-1.5 sm:px-2 font-medium text-right hidden sm:table-cell">Rumo</th>
        </tr>
      </thead>
      <tbody>
        {linhas.map((a) => {
          const s = sinalDe(a), escolhido = a.ticker === sel;
          return (
            <tr key={a.ticker} onClick={() => onSel(a.ticker)}
              className={`cursor-pointer border-b border-linha ${escolhido ? "bg-realce shadow-[inset_3px_0_0_rgb(var(--destaque))]" : "hover:bg-campo/60"}`}>
              <td className="py-3.5 px-1.5 sm:px-2 sm:pl-4">
                <button type="button" aria-pressed={escolhido} className="flex items-center gap-3 text-left">
                  <span className="max-[359px]:hidden"><Simbolo a={a} /></span>
                  <span className="flex flex-col"><span className="font-semibold text-[15px]">{a.nome}</span><span className="text-xs text-texto-3">{a.ticker.replace(".SA", "")}</span></span>
                </button>
              </td>
              <td className="py-3.5 px-1.5 sm:px-2 text-right font-semibold text-[15px] tabular-nums whitespace-nowrap">{moeda(a.preco, a.moeda)}</td>
              <td className="py-3.5 px-1.5 sm:px-2 text-right"><Variacao v={a.var_pct} /></td>
              <td className="py-3.5 px-1.5 sm:px-2 text-right hidden sm:table-cell"><Variacao v={mes(a)} /></td>
              <td className="py-3.5 px-1.5 sm:px-2 pl-6 hidden md:table-cell"><MiniGrafico serie={series[a.ticker]} /></td>
              <td className={`py-3.5 px-1.5 sm:px-2 text-right font-medium hidden sm:table-cell ${corDe(s.lado)}`}>{s.curto}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
