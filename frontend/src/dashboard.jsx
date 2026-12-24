import { useEffect, useRef, useState } from "react";
import { lerAtivos, lerSerie } from "./dados.js";
import { Detalhe, Explicacao } from "./detalhe.jsx";
import { dataBR, simplificar } from "./formato.js";
import { Icone, Marca } from "./pecas.jsx";
import { Resumo } from "./resumo.jsx";
import { Tabela } from "./tabela.jsx";
import { useTema } from "./tema.js";

const ABAS = {
  TODOS: ["Todos", "Escolha um ativo para ver o histórico e a explicação."],
  CRYPTO: ["Criptomoedas", "Moedas digitais, como o Bitcoin. Preços em dólar, que oscilam bastante, inclusive no fim de semana."],
  FII: ["Fundos imobiliários", "Fundos que investem em imóveis ou títulos do setor e costumam pagar renda todo mês. Preços em reais."],
};

function Topo({ busca, onBusca, atualizado }) {
  const [tema, alternar] = useTema();
  const campo = useRef(null);
  useEffect(() => {
    const atalho = (e) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
      e.preventDefault();
      campo.current?.focus();
    };
    addEventListener("keydown", atalho);
    return () => removeEventListener("keydown", atalho);
  }, []);

  return (
    <header className="sticky top-0 z-20 bg-fundo border-b border-linha">
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 h-16 flex items-center gap-3 md:gap-6">
        <a href="./" aria-label="CoinView, página inicial" className="flex items-center gap-0.5 font-logo text-xl">
          {/* No logo, o símbolo faz o papel da letra C */}
          <Marca /><span aria-hidden="true" className="hidden sm:inline">oinView</span>
        </a>
        <label className="flex-1 md:flex-none md:w-80 md:ml-auto min-w-0 flex items-center gap-2 h-10 px-3 rounded-lg bg-campo text-texto-3 focus-within:outline focus-within:outline-2 focus-within:outline-destaque">
          <Icone nome="busca" className="w-4 h-4" />
          <input ref={campo} type="search" value={busca} onChange={(e) => onBusca(e.target.value)} placeholder="Buscar ativo" aria-label="Buscar ativo"
            className="flex-1 min-w-0 bg-transparent text-sm text-texto placeholder:text-texto-3 outline-none [&::-webkit-search-cancel-button]:hidden" />
          {busca
            ? <button type="button" onClick={() => onBusca("")} aria-label="Limpar busca"><Icone nome="fechar" className="w-4 h-4" /></button>
            : <kbd className="hidden md:block font-sans text-xs px-1.5 rounded border border-linha bg-fundo">/</kbd>}
        </label>
        {atualizado && <span className="hidden lg:block text-sm text-texto-3 whitespace-nowrap">Atualizado em {dataBR(atualizado)}</span>}
        <button type="button" onClick={alternar} aria-label={tema === "escuro" ? "Usar modo claro" : "Usar modo escuro"}
          className="grid place-items-center w-10 h-10 flex-none rounded-lg border border-linha hover:bg-campo">
          <Icone nome={tema === "escuro" ? "sol" : "lua"} />
        </button>
      </div>
    </header>
  );
}

export default function Dashboard() {
  const [ativos, setAtivos] = useState([]);
  const [series, setSeries] = useState({}); // últimos 30 dias de cada ativo, para a tabela
  const [sel, setSel] = useState(null);
  const [erro, setErro] = useState(null);
  const [atualizado, setAtualizado] = useState(null);
  const [aba, setAba] = useState("TODOS");
  const [busca, setBusca] = useState("");
  const detalhe = useRef(null);

  // Os preços são de fechamento diário: basta carregar uma vez.
  useEffect(() => {
    let vivo = true;
    lerAtivos()
      .then((d) => {
        if (!vivo) return;
        setAtivos(d.ativos);
        setAtualizado(d.atualizado_em);
        setSel(d.ativos[0]?.ticker ?? null);
        for (const { ticker } of d.ativos) {
          lerSerie(ticker, "1M").then((s) => vivo && setSeries((v) => ({ ...v, [ticker]: s }))).catch(() => {});
        }
      })
      .catch((e) => vivo && setErro(e.message));
    return () => { vivo = false; };
  }, []);

  function escolher(ticker) {
    setSel(ticker);
    // Com uma coluna só, o detalhe fica abaixo da tabela: leva a pessoa até ele.
    if (matchMedia("(max-width: 1279px)").matches) detalhe.current?.scrollIntoView({ behavior: "smooth" });
  }

  const atual = ativos.find((a) => a.ticker === sel);
  const termo = simplificar(busca);
  const visiveis = ativos.filter((a) => (aba === "TODOS" || a.classe === aba) && simplificar(`${a.nome} ${a.ticker}`).includes(termo));

  return (
    <>
      <Topo busca={busca} onBusca={(v) => { setBusca(v); if (v) setAba("TODOS"); }} atualizado={atualizado} />
      <main className="max-w-[1440px] mx-auto px-4 md:px-8 py-8 md:py-10 flex flex-col gap-10 md:gap-12">
        {erro && (
          <p role="alert" className="border border-queda text-queda rounded-lg px-5 py-3">
            Não foi possível carregar os dados ({erro}). Tente recarregar a página.
          </p>
        )}
        {!ativos.length && !erro && <p className="text-texto-3">Carregando...</p>}
        {ativos.length > 0 && (
          <>
            <Resumo ativos={ativos} onSel={escolher} />
            <div className="grid xl:grid-cols-[minmax(0,1fr)_33rem] gap-8 items-start xl:grid-rows-[auto_1fr]">
              <section aria-label="Ativos" className="min-w-0">
                <div className="flex gap-4 sm:gap-6 overflow-x-auto border-b border-linha" role="group" aria-label="Tipo de ativo">
                  {Object.entries(ABAS).map(([k, [nome]]) => (
                    <button key={k} type="button" aria-pressed={k === aba} onClick={() => setAba(k)}
                      className={`pb-3 border-b-[3px] text-base sm:text-lg font-semibold whitespace-nowrap ${k === aba ? "border-destaque text-texto" : "border-transparent text-texto-3 hover:text-texto"}`}>
                      {nome}
                    </button>
                  ))}
                </div>
                <p className="mt-4 mb-3 text-sm text-texto-2 max-w-[65ch]">{ABAS[aba][1]}</p>
                {visiveis.length > 0
                  ? <Tabela itens={visiveis} series={series} sel={sel} onSel={escolher} />
                  : <p className="py-10 text-texto-2">Nenhum ativo encontrado para “{busca}”. O painel acompanha {ativos.map((a) => a.nome).join(", ")}.</p>}
              </section>
              <div ref={detalhe} className="min-w-0 scroll-mt-20 xl:row-span-2">{atual && <Detalhe key={atual.ticker} a={atual} />}</div>
              {atual && <Explicacao key={atual.ticker} a={atual} />}
            </div>
          </>
        )}
        <footer className="border-t border-linha pt-5 text-xs leading-relaxed text-texto-3 max-w-none">
          Os preços são do último dia fechado, não em tempo real. Fonte: Yahoo Finance. As explicações partem desses números e podem conter imprecisões.
          Este painel é informativo e não é recomendação de investimento.
        </footer>
      </main>
    </>
  );
}
