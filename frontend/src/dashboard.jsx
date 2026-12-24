import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { ABAS } from "./categorias.js";
import { lerFundos, lerListas } from "./dados.js";
import { Detalhe } from "./detalhe.jsx";
import { hashDe, idDoHash } from "./endereco.js";
import { favoritos, useFavoritos } from "./favoritos.js";
import { simplificar } from "./formato.js";
import { Planejar } from "./pagina-planejar.jsx";
import { Icone, Marca } from "./pecas.jsx";
import { Resumo } from "./resumo.jsx";
import { Tabela } from "./tabela.jsx";
import { useTema } from "./tema.js";
import { acompanhar, useEstado } from "./vivo.js";

const ESTADOS = {
  aovivo: ["bg-alta", "Ao vivo"],
  conectando: ["bg-destaque", "Conectando"],
  parado: ["bg-queda", "Sem conexão ao vivo"],
};
function AoVivo() {
  const [cor, texto] = ESTADOS[useEstado()];
  return (
    <span role="status" className="flex items-center gap-2 text-sm text-texto-2 whitespace-nowrap">
      <span aria-hidden="true" className={`w-2 h-2 rounded-full ${cor}`} /><span className="hidden sm:inline">{texto}</span>
    </span>
  );
}

// O endereço guarda a página (#planejar), para dar para abrir direto e usar o voltar do navegador.
const lerPagina = () => (location.hash === "#planejar" ? "planejar" : "mercados");
function usePagina() {
  const [pagina, setPagina] = useState(lerPagina);
  useEffect(() => {
    const aoMudar = () => {
      const p = lerPagina();
      setPagina(p);
      if (idDoHash(location.hash)) return;
      document.title = p === "planejar" ? "Planejar | CoinView" : "CoinView";
      scrollTo(0, 0);
    };
    addEventListener("hashchange", aoMudar);
    return () => removeEventListener("hashchange", aoMudar);
  }, []);
  return pagina;
}

function Paginas({ pagina, className }) {
  return (
    <nav aria-label="Páginas" className={className}>
      {[["mercados", "#mercados", "Mercados"], ["planejar", "#planejar", "Planejar"]].map(([id, href, nome]) => (
        <a key={id} href={href} aria-current={id === pagina ? "page" : undefined}
          className={`font-semibold ${id === pagina ? "text-texto" : "text-texto-3 hover:text-texto"}`}>{nome}</a>
      ))}
    </nav>
  );
}

function Topo({ pagina, busca, onBusca }) {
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
        <Paginas pagina={pagina} className="hidden md:flex gap-6 ml-2 mr-auto" />
        {pagina === "planejar" ? <span className="flex-1 md:hidden" /> : <><label className="flex-1 md:flex-none md:w-52 lg:w-80 min-w-0 flex items-center gap-2 h-10 px-3 rounded-lg bg-campo text-texto-3 focus-within:outline focus-within:outline-2 focus-within:outline-destaque">
          <Icone nome="busca" className="w-4 h-4" />
          <input ref={campo} type="search" value={busca} onChange={(e) => onBusca(e.target.value)} placeholder="Buscar ativo ou CNPJ" aria-label="Buscar ativo"
            className="flex-1 min-w-0 bg-transparent text-sm text-texto placeholder:text-texto-3 outline-none [&::-webkit-search-cancel-button]:hidden" />
          {busca
            ? <button type="button" onClick={() => onBusca("")} aria-label="Limpar busca"><Icone nome="fechar" className="w-4 h-4" /></button>
            : <kbd className="hidden md:block font-sans text-xs px-1.5 rounded border border-linha bg-fundo">/</kbd>}
        </label>
        <AoVivo /></>}
        <button type="button" onClick={alternar} aria-label={tema === "escuro" ? "Usar modo claro" : "Usar modo escuro"}
          className="grid place-items-center w-10 h-10 flex-none rounded-lg border border-linha hover:bg-campo">
          <Icone nome={tema === "escuro" ? "sol" : "lua"} />
        </button>
      </div>
      <Paginas pagina={pagina} className="md:hidden flex gap-6 px-4 pb-3 text-sm" />
    </header>
  );
}

const chaves = new WeakMap(); // o texto de busca de cada ativo, montado uma vez só
function chaveDe(a) {
  if (!chaves.has(a)) chaves.set(a, simplificar(`${a.cod} ${a.nome} ${a.cnpj ?? ""}`));
  return chaves.get(a);
}
/** Código igual primeiro, depois o que começa com o termo; o resto na ordem da lista. */
function buscar(ativos, termo) {
  const nota = (a) => (simplificar(a.cod) === termo || simplificar(a.nome) === termo ? 0 : chaveDe(a).startsWith(termo) || simplificar(a.nome).startsWith(termo) ? 1 : 2);
  return ativos.filter((a) => chaveDe(a).includes(termo)).map((a) => [nota(a), a]).sort((x, y) => x[0] - y[0]).map(([, a]) => a);
}

export default function Dashboard() {
  const pagina = usePagina();
  const [ativos, setAtivos] = useState([]);
  const [fundos, setFundos] = useState(null); // { dia, fundos }, lido só quando precisa
  const [erroFundos, setErroFundos] = useState(false);
  const [quandoFoi, setQuandoFoi] = useState({});
  const [sel, setSel] = useState(null);
  const [erro, setErro] = useState(null);
  // Quem já tem favoritos começa por eles
  const [aba, setAba] = useState(() => (favoritos().length ? "FAVORITOS" : "DESTAQUES"));
  const marcados = useFavoritos();
  const [pedido, setPedido] = useState(() => idDoHash(location.hash)); // ativo que veio no endereço
  const [classe, setClasse] = useState(null);
  const [busca, setBusca] = useState("");
  const termo = simplificar(useDeferredValue(busca));
  const detalhe = useRef(null);

  useEffect(() => {
    let vivo = true, parar = () => {};
    lerListas()
      .then((d) => {
        if (!vivo) return;
        setAtivos(d.ativos);
        setQuandoFoi(d.quando);
        setSel(d.ativos[0]);
        parar = acompanhar(d.ativos);
      })
      .catch((e) => vivo && setErro(e.message));
    return () => { vivo = false; parar(); };
  }, []);

  useEffect(() => {
    const aoMudar = () => setPedido(idDoHash(location.hash));
    addEventListener("hashchange", aoMudar);
    return () => removeEventListener("hashchange", aoMudar);
  }, []);

  const querFundos = ABAS[aba].fundos || termo.length >= 3 || pedido?.startsWith("f:") || (aba === "FAVORITOS" && marcados.some((id) => id.startsWith("f:")));
  useEffect(() => {
    if (!querFundos || fundos) return;
    let vivo = true;
    lerFundos().then((d) => { if (vivo) { setFundos(d); setErroFundos(false); } }).catch(() => vivo && setErroFundos(true));
    return () => { vivo = false; };
  }, [querFundos, fundos]);

  // Abre o ativo do endereço assim que a lista dele chega
  const achado = pedido && (pedido.startsWith("f:") ? fundos?.fundos : ativos)?.find((a) => a.id === pedido);
  if (achado) {
    setPedido(null);
    setSel(achado);
  }
  const veioDoLink = useRef(!!pedido);
  useEffect(() => {
    if (!veioDoLink.current || pedido || !sel) return;
    veioDoLink.current = false;
    document.title = `${sel.nome} | CoinView`;
    detalhe.current?.scrollIntoView(); // quem abre um link quer ver o ativo, não o resumo
  }, [pedido, sel]);

  const visiveis = useMemo(() => {
    const todos = fundos ? [...ativos, ...fundos.fundos] : ativos;
    if (termo) return buscar(todos, termo);
    if (aba === "FAVORITOS") return marcados.map((id) => todos.find((a) => a.id === id)).filter(Boolean);
    const { filtro, ordem } = ABAS[aba];
    const lista = todos.filter((a) => filtro(a) && (!classe || a.classe === classe));
    return ordem ? lista.sort(ordem) : lista;
  }, [ativos, fundos, aba, classe, termo, marcados]);

  function escolher(a) {
    setSel(a);
    document.title = `${a.nome} | CoinView`;
    history.replaceState(null, "", hashDe(a)); // o endereço da barra já serve para compartilhar
    // Com uma coluna só, o detalhe fica abaixo da tabela: leva a pessoa até ele.
    if (matchMedia("(max-width: 1279px)").matches) detalhe.current?.scrollIntoView({ behavior: "smooth" });
  }

  const info = termo ? { texto: `${visiveis.length.toLocaleString("pt-BR")} ${visiveis.length === 1 ? "resultado" : "resultados"} para “${busca.trim()}”.` } : ABAS[aba];
  const esperando = querFundos && !fundos;
  const dolar = useMemo(() => ativos.find((a) => a.id === "m:USD"), [ativos]);
  const quandoTudo = { ...quandoFoi, diaDosFundos: fundos?.dia };

  return (
    <>
      <Topo pagina={pagina} busca={busca} onBusca={(v) => { if (v && !busca) scrollTo(0, 0); setBusca(v); }} />
      {pagina === "planejar" ? <Planejar /> : <main className="max-w-[1440px] mx-auto px-4 md:px-8 py-8 md:py-10 flex flex-col gap-10 md:gap-12">
        {erro && (
          <p role="alert" className="border border-queda text-queda rounded-lg px-5 py-3">
            Não foi possível carregar os dados ({erro}). Tente recarregar a página.
          </p>
        )}
        {!ativos.length && !erro && <p className="text-texto-3">Carregando...</p>}
        {ativos.length > 0 && (
          <>
            {/* Buscando, os resultados sobem para o topo */}
            {!termo && <Resumo ativos={ativos} onSel={escolher} />}
            <div>
              <div className="flex gap-5 lg:gap-7 overflow-x-auto border-b border-linha" role="group" aria-label="Tipo de ativo">
                {Object.entries(ABAS).map(([k, { nome }]) => {
                  const ativa = k === aba && !termo;
                  return (
                    <button key={k} type="button" aria-pressed={ativa} onClick={() => { setAba(k); setClasse(null); setBusca(""); }}
                      className={`pb-3 border-b-[3px] text-base font-semibold whitespace-nowrap ${ativa ? "border-destaque text-texto" : "border-transparent text-texto-3 hover:text-texto"}`}>
                      {nome}
                    </button>
                  );
                })}
              </div>
              <div className="mt-6 grid xl:grid-cols-[minmax(0,1fr)_33rem] gap-8 items-start">
                <section aria-label="Ativos" className="min-w-0">
                  <p className="mb-3 text-sm text-texto-2 max-w-[75ch]">{info.texto}</p>
                  {info.fundos && (
                    <div className="mb-2 flex flex-wrap gap-2" role="group" aria-label="Classe do fundo">
                      {[null, "Renda fixa", "Ações", "Multimercado", "Cambial"].map((c) => (
                        <button key={c} type="button" aria-pressed={c === classe} onClick={() => setClasse(c)}
                          className={`h-9 px-3 rounded-lg text-sm font-medium ${c === classe ? "bg-campo text-texto" : "text-texto-3 hover:text-texto"}`}>
                          {c ?? "Todos"}
                        </button>
                      ))}
                    </div>
                  )}
                  {visiveis.length > 0 && (
                    <Tabela key={`${aba}|${classe}|${termo}|${!!fundos}|${aba === "FAVORITOS" ? marcados.length : ""}`} itens={visiveis} sel={sel?.id} onSel={escolher}
                      grafico={info.grafico} tamanho={info.tamanho} fundos={info.fundos} />
                  )}
                  {aba === "FAVORITOS" && !termo && !marcados.length && (
                    <p className="py-6 text-texto-2">Você ainda não tem favoritos. Escolha um ativo e toque na estrela para ele aparecer aqui.</p>
                  )}
                  {esperando && !erroFundos && <p className="py-6 text-texto-3">Carregando os fundos de investimento...</p>}
                  {esperando && erroFundos && <p className="py-6 text-queda">A lista de fundos de investimento não carregou. Troque de aba e volte para tentar de novo.</p>}
                  {termo && !visiveis.length && !esperando && <p className="py-6 text-texto-2">Confira a grafia ou busque pelo código, como BTC, MXRF11 ou USD.</p>}
                </section>
                <div ref={detalhe} className="min-w-0 scroll-mt-28 md:scroll-mt-20 xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto">
                  {sel && <Detalhe key={sel.id} a={sel} dolar={dolar} quandoFoi={quandoTudo} />}
                </div>
              </div>
            </div>
          </>
        )}
        <footer className="border-t border-linha pt-5 text-xs leading-relaxed text-texto-3">
          Fontes: Binance e <a className="underline" href="https://www.coingecko.com">CoinGecko</a> (criptomoedas), AwesomeAPI e Frankfurter (moedas), brapi e Yahoo Finance (bolsa) e{" "}
          <a className="underline" href="https://dados.cvm.gov.br">CVM</a> (fundos de investimento). Os valores podem ter atraso ou erro.
          Este painel é informativo e não é recomendação de investimento.
        </footer>
      </main>}
    </>
  );
}
