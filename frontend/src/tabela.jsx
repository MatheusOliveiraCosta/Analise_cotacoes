import { useState } from "react";
import { curto } from "./formato.js";
import { MiniGrafico } from "./grafico.jsx";
import { DiaVivo, Estrela, PrecoVivo, Simbolo, Variacao } from "./pecas.jsx";
import { agora } from "./vivo.js";

const POR_VEZ = 50;
const CELULA = "py-3.5 px-1.5 sm:px-2";

function Titulo({ chave, ordem, onOrdem, className = "", children }) {
  const ativa = ordem.chave === chave;
  return (
    <th scope="col" aria-sort={ativa ? (ordem.desc ? "descending" : "ascending") : undefined} className={`py-3 px-1.5 sm:px-2 font-medium whitespace-nowrap ${className}`}>
      <button type="button" onClick={() => onOrdem(chave)} className={`inline-flex items-center gap-1.5 hover:text-texto ${ativa ? "text-texto" : ""}`}>
        {children}
        <svg aria-hidden="true" viewBox="0 0 8 12" className="w-2 h-3" fill="currentColor">
          <path d="M4 0l3.5 4.5h-7z" opacity={ativa && !ordem.desc ? 1 : 0.35} /><path d="M4 12L.5 7.5h7z" opacity={ativa && ordem.desc ? 1 : 0.35} />
        </svg>
      </button>
    </th>
  );
}

const VALOR = { nome: (a) => a.nome, dia: (a) => agora(a).dia, mes: (a) => a.mes, ano: (a) => a.ano, tam: (a) => a.tam };

function ordenar(itens, { chave, desc }) {
  const valor = VALOR[chave];
  // Quem não tem o dado vai sempre para o fim
  return [...itens].sort((a, b) => {
    const va = valor(a), vb = valor(b);
    if (va == null || vb == null) return (va == null) - (vb == null);
    const c = typeof va === "string" ? va.localeCompare(vb, "pt-BR") : va - vb;
    return desc ? -c : c;
  });
}

function Linha({ a, escolhido, onSel, ver }) {
  return (
    <tr onClick={() => onSel(a)}
      className={`cursor-pointer border-b border-linha ${escolhido ? "bg-realce shadow-[inset_3px_0_0_rgb(var(--destaque))]" : "hover:bg-campo/60"}`}>
      <td className="hidden sm:table-cell w-10 pl-2"><Estrela a={a} className="w-9 h-9" /></td>
      <td className={CELULA}>
        <button type="button" aria-pressed={escolhido} className="flex items-center gap-3 text-left">
          <span className="max-[359px]:hidden"><Simbolo a={a} /></span>
          <span className="flex flex-col min-w-0">
            <span className="font-semibold text-[15px] leading-snug line-clamp-2 [overflow-wrap:anywhere]">{a.nome}</span>
            <span className="text-xs text-texto-3">{a.tipo === "fundo" ? a.classe : a.cod}</span>
          </span>
        </button>
      </td>
      <td className={`${CELULA} text-right font-semibold text-[15px] max-[359px]:text-[13px] tabular-nums whitespace-nowrap`}><PrecoVivo a={a} /></td>
      <td className={`${CELULA} text-right max-[359px]:text-xs`}><DiaVivo a={a} /></td>
      <td className={`${CELULA} text-right hidden sm:table-cell`}><Variacao v={a.mes} /></td>
      {ver.ano && <td className={`${CELULA} text-right hidden sm:table-cell`}><Variacao v={a.ano} /></td>}
      {ver.grafico && <td className={`${CELULA} pl-6 hidden md:table-cell`}><MiniGrafico valores={a.mini} /></td>}
      {ver.tam && <td className={`${CELULA} text-right text-texto-2 tabular-nums whitespace-nowrap hidden sm:table-cell`}>{curto(a.tam, a.moeda)}</td>}
    </tr>
  );
}

/** Troque a key ao mudar de lista: a ordem e a quantidade voltam ao começo. */
export function Tabela({ itens, sel, onSel, grafico, tamanho, fundos }) {
  const [ordem, setOrdem] = useState(null);
  const [limite, setLimite] = useState(POR_VEZ);
  // A posição é decidida no clique, e não a cada preço novo, senão as linhas fugiriam do mouse.
  const [ordenados, setOrdenados] = useState(null);
  const lista = ordenados ?? itens;
  const ver = { ano: fundos, grafico: !fundos, tam: tamanho };

  function escolherOrdem(chave) {
    // Números começam do maior; nomes, do A.
    const nova = { chave, desc: ordem?.chave === chave ? !ordem.desc : chave !== "nome" };
    setOrdem(nova);
    setOrdenados(ordenar(itens, nova));
  }
  const t = { ordem: ordem ?? {}, onOrdem: escolherOrdem };

  return (
    <>
      <table className="w-full text-left text-sm">
        <thead className="text-texto-3 border-b border-linha">
          <tr>
            <th scope="col" className="hidden sm:table-cell"><span className="sr-only">Favorito</span></th>
            <Titulo chave="nome" {...t}>Nome</Titulo>
            <th scope="col" className="py-3 px-1.5 sm:px-2 font-medium text-right">{fundos ? "Cota" : "Preço"}</th>
            <Titulo chave="dia" {...t} className="text-right">No dia</Titulo>
            <Titulo chave="mes" {...t} className="text-right hidden sm:table-cell">30 dias</Titulo>
            {ver.ano && <Titulo chave="ano" {...t} className="text-right hidden sm:table-cell">12 meses</Titulo>}
            {ver.grafico && <th scope="col" className="py-3 px-2 pl-6 font-medium whitespace-nowrap hidden md:table-cell">{grafico ? `Gráfico de ${grafico}` : "Gráfico"}</th>}
            {ver.tam && <Titulo chave="tam" {...t} className="text-right hidden sm:table-cell">{tamanho}</Titulo>}
          </tr>
        </thead>
        <tbody>
          {lista.slice(0, limite).map((a) => <Linha key={a.id} a={a} escolhido={a.id === sel} onSel={onSel} ver={ver} />)}
        </tbody>
      </table>
      {lista.length > limite && (
        <div className="flex items-center justify-between gap-4 pt-5 text-sm text-texto-2">
          <span>Mostrando {limite.toLocaleString("pt-BR")} de {lista.length.toLocaleString("pt-BR")}</span>
          <button type="button" onClick={() => setLimite((n) => n + POR_VEZ)} className="h-10 px-4 rounded-lg border border-linha font-semibold text-texto hover:bg-campo">Mostrar mais</button>
        </div>
      )}
    </>
  );
}
