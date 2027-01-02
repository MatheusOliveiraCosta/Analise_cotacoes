import { useDeferredValue, useId, useMemo, useRef, useState } from "react";
import { buscar } from "./busca.js";
import { apagarCarteira, guardarAtivo, removerAtivo, trocarCarteira, useCarteira } from "./carteira-salva.js";
import { calcularCarteira, emReais, lerQuantidade, somaConhecida, textoDaParte, textoDaQuantidade, valorDoAtivo } from "./carteira.js";
import { Copia } from "./copia-carteira.jsx";
import { CAIXA, ENTRADA, PRINCIPAL, SECUNDARIO, TEXTO_BOTAO } from "./estilos.js";
import { moeda, simplificar } from "./formato.js";
import { useFundos } from "./fundos.js";
import { Comparacao, Metas } from "./metas-carteira.jsx";
import { apagarMetas, guardarMetas, useMetas } from "./metas-salvas.js";
import { Confirmar, Icone, Simbolo } from "./pecas.jsx";
import { Simulador } from "./simulador.jsx";
import { usePreco, usePrecos } from "./vivo.js";

const MOSTRA = 6; // resultados da busca
const TIPOS = { c: "cripto", m: "moeda", b: "bolsa", f: "fundo" };

const temCotas = (a) => a.tipo === "bolsa" || a.tipo === "fundo";
const emOncas = (a) => a.nome.endsWith("(onça)");

/** "10 cotas", "2 onças" ou "0,5 BTC" */
function comUnidade(a, q) {
  const unidade = temCotas(a) ? (q === 1 ? "cota" : "cotas") : emOncas(a) ? (q === 1 ? "onça" : "onças") : a.cod;
  return `${textoDaQuantidade(q)} ${unidade}`;
}
function ajudaDe(a) {
  if (temCotas(a)) return "O número de cotas, que aparece no app do banco ou da corretora.";
  if (a.tipo === "cripto") return "Pode ser menos de uma unidade, como 0,015.";
  return emOncas(a) ? "Em onças. Uma onça tem cerca de 31,1 gramas." : "Quanto você tem nessa moeda, como 150,50.";
}

/** Campo da quantidade, usado para adicionar e para editar. O texto embaixo mostra como o número foi entendido, sem o preço: arredondado, ele faria a conta parecer errada. */
function Quantidade({ a, inicial, botao, onGuardar, onCancelar }) {
  const [texto, setTexto] = useState(inicial ? textoDaQuantidade(inicial) : "");
  const [tentou, setTentou] = useState(false);
  const campo = useRef(null);
  const { preco } = usePreco(a);
  const q = lerQuantidade(texto);
  const valor = valorDoAtivo(q, preco);
  const invalida = q == null && (tentou || texto.trim() !== "");
  const id = useId();

  function enviar(e) {
    e.preventDefault();
    if (q != null) return onGuardar(q);
    setTentou(true);
    campo.current.focus();
  }
  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">Quantidade<span className="sr-only"> de {a.nome}</span></label>
      <span className={CAIXA}>
        <input ref={campo} id={id} autoFocus inputMode="decimal" autoComplete="off" maxLength={40} value={texto} onChange={(e) => setTexto(e.target.value)}
          aria-invalid={invalida} aria-describedby={`${id}-ajuda`} placeholder="0" className={`${ENTRADA} tabular-nums`} />
      </span>
      <span id={`${id}-ajuda`} aria-live={invalida ? "polite" : "off"} className={`leading-relaxed [overflow-wrap:anywhere] ${invalida ? "text-queda" : "text-texto-2"}`}>
        {invalida ? "Escreva um número maior que zero, como 10 ou 0,5."
          : valor != null ? `${comUnidade(a, q)}: ${moeda(valor, a.moeda)} pelo preço de agora.`
            : ajudaDe(a)}
      </span>
      <span className="mt-2 flex flex-wrap gap-2">
        <button type="submit" className={PRINCIPAL}>{botao}</button>
        <button type="button" onClick={onCancelar} className={SECUNDARIO}>Cancelar</button>
      </span>
    </form>
  );
}

function Nome({ a }) {
  return (
    <span className="flex items-center gap-3 min-w-0 text-left">
      <Simbolo a={a} />
      <span className="flex flex-col min-w-0">
        <span className="font-semibold text-[15px] leading-snug line-clamp-2 [overflow-wrap:anywhere]">{a.nome}</span>
        <span className="text-xs text-texto-3">{a.tipo === "fundo" ? a.classe : a.cod}</span>
      </span>
    </span>
  );
}

function Adicionar({ ativos, erro, itens, onGuardar }) {
  const [busca, setBusca] = useState("");
  const [escolhido, setEscolhido] = useState(null);
  const termo = simplificar(useDeferredValue(busca));
  const [fundos, erroFundos] = useFundos(termo.length >= 3);
  const achados = useMemo(() => (termo ? buscar(fundos ? [...ativos, ...fundos.fundos] : ativos, termo) : []), [ativos, fundos, termo]);
  const jaTem = escolhido && itens.find((x) => x.id === escolhido.id)?.quantidade;

  function guardar(q) {
    onGuardar(escolhido, q);
    setEscolhido(null);
    setBusca("");
  }
  return (
    <section aria-label="Adicionar ativo" className="border border-linha bg-painel rounded-2xl p-5 md:p-6 min-w-0">
      <h2 className="mb-4 text-xl font-bold tracking-tight">Adicionar ativo</h2>
      {escolhido ? (
        <div className="flex flex-col gap-5">
          <Nome a={escolhido} />
          {jaTem && <p className="text-texto-2">Você já tem {comUnidade(escolhido, jaTem)}. O número que escrever aqui fica no lugar desse.</p>}
          <Quantidade key={escolhido.id} a={escolhido} inicial={jaTem} botao={jaTem ? "Trocar quantidade" : "Adicionar"} onGuardar={guardar} onCancelar={() => setEscolhido(null)} />
        </div>
      ) : (
        <>
          <label className="flex flex-col gap-1.5">
            <span className="font-medium">Qual ativo você tem?</span>
            <span className={CAIXA}>
              <Icone nome="busca" className="w-4 h-4" />
              <input type="search" autoComplete="off" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome, código ou CNPJ" className={ENTRADA} />
            </span>
          </label>
          {achados.length > 0 && (
            <ul aria-label="Resultados" className="mt-3 divide-y divide-linha">
              {achados.slice(0, MOSTRA).map((a) => (
                <li key={a.id}>
                  <button type="button" onClick={() => setEscolhido(a)} className="w-full py-2.5 px-2 rounded-lg hover:bg-campo"><Nome a={a} /></button>
                </li>
              ))}
            </ul>
          )}
          <div role="status" className="text-texto-2">
            {achados.length > MOSTRA && <p className="mt-3">Mostrando {MOSTRA} de {achados.length.toLocaleString("pt-BR")}. Escreva mais para achar o seu.</p>}
            {termo.length >= 3 && !fundos && <p className="mt-3">{erroFundos ? "A lista de fundos de investimento não carregou. Os outros ativos aparecem normalmente." : "Procurando também nos fundos de investimento..."}</p>}
            {termo && !ativos.length && !erro && <p className="mt-3">Carregando os ativos...</p>}
            {termo && !achados.length && (ativos.length > 0 || erro) && (fundos || erroFundos || termo.length < 3) && <p className="mt-3">Nada encontrado. Confira a grafia ou busque pelo código, como BTC, MXRF11 ou USD.</p>}
          </div>
        </>
      )}
    </section>
  );
}

/** O total só aparece com o preço de todos os ativos. Faltando algum, diz o que ficou de fora e chama a soma de parcial. */
function Total({ ativos, total, dolar, carregando }) {
  const semPreco = ativos.filter((x) => x.valorOriginal == null);
  const semDolar = ativos.filter((x) => x.valorOriginal != null && x.valor == null);
  const soma = total ?? somaConhecida(ativos);
  const nomes = (lista) => lista.map((x) => x.a.nome).join(", ");
  return (
    <div role="group" aria-label="Valor da carteira" className="border border-linha bg-painel rounded-2xl p-5 md:p-6 min-w-0">
      {carregando ? <p className="text-texto-2">Carregando os preços para somar...</p> : (
        <>
          <p className="text-texto-2">{total == null && soma != null ? "Soma parcial em reais" : "Total em reais"}</p>
          <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums [overflow-wrap:anywhere]">{soma != null ? moeda(soma, "BRL") : "Não dá para calcular agora"}</p>
          {total == null && (
            <div className="mt-3 flex flex-col gap-1 leading-relaxed [overflow-wrap:anywhere]">
              {semPreco.length > 0 && <p className="text-queda">Sem preço agora: {nomes(semPreco)}.</p>}
              {semDolar.length > 0 && <p className="text-queda">Sem a cotação do dólar para converter: {nomes(semDolar)}.</p>}
              {soma != null && <p className="text-texto-2">O que falta ficou fora da soma, então este não é o total da sua carteira.</p>}
            </div>
          )}
          {dolar != null && ativos.some((x) => x.a.moeda === "USD" && x.valor != null) && <p className="mt-2 text-texto-2">Criptomoedas convertidas com o dólar a {moeda(dolar, "BRL")}.</p>}
        </>
      )}
    </div>
  );
}

/** Junta cada ativo com o preço de agora. Quem usa fica separado da página, para um preço novo não redesenhar a busca. */
function useValores({ itens, ativoDe, dolar }) {
  const lista = itens.map((x) => ({ ...x, a: ativoDe(x.id) }));
  const precos = usePrecos(dolar ? [...lista.map((x) => x.a), dolar] : lista.map((x) => x.a));
  const cotacao = dolar ? precos.at(-1) : null;
  const carteira = calcularCarteira(lista.map((x, i) => ({
    ...x, valorOriginal: valorDoAtivo(x.quantidade, precos[i]), precoEmReais: emReais(precos[i], x.a.moeda, cotacao),
  })));
  return { ...carteira, cotacao };
}

function Lista({ itens, ativoDe, dolar, carregando, onGuardar, onRemover }) {
  const { total, ativos, cotacao } = useValores({ itens, ativoDe, dolar });
  return (
    <>
      <Total ativos={ativos} total={total} dolar={cotacao} carregando={itens.some((x) => carregando(x.id))} />
      <ul className="border-t border-linha">
        {ativos.map((x) => <Item key={x.id} {...x} semPreco={carregando(x.id) ? "Carregando..." : "Sem preço agora"} onGuardar={onGuardar} onRemover={onRemover} />)}
      </ul>
    </>
  );
}

function CarteiraEMeta({ itens, ativoDe, dolar, carregando, metas }) {
  const { ativos } = useValores({ itens, ativoDe, dolar });
  return <Comparacao ativos={ativos} metas={metas} carregando={itens.some((x) => carregando(x.id))} />;
}

function CarteiraESimulador({ itens, ativoDe, dolar, metas }) {
  const { ativos } = useValores({ itens, ativoDe, dolar });
  return <Simulador ativos={ativos} metas={metas} />;
}

function Item({ a, quantidade, valor, valorOriginal, parte, semPreco, onGuardar, onRemover }) {
  const [editando, setEditando] = useState(false);
  const emDolar = a.moeda === "USD" && valorOriginal != null;
  return (
    <li className="py-4 border-b border-linha flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <Nome a={a} />
        <span className="flex flex-col items-end text-right min-w-0">
          <span className="font-semibold text-[15px] tabular-nums">{valor != null ? moeda(valor, "BRL") : emDolar ? moeda(valorOriginal, "USD") : semPreco}</span>
          {emDolar && valor != null && <span className="text-texto-2 tabular-nums">{moeda(valorOriginal, "USD")}</span>}
          <span className="text-texto-2 tabular-nums [overflow-wrap:anywhere]">{comUnidade(a, quantidade)}</span>
          {parte != null && <span className="text-texto-2 tabular-nums">{textoDaParte(parte)} do total</span>}
        </span>
      </div>
      {editando ? (
        <Quantidade a={a} inicial={quantidade} botao="Salvar" onGuardar={(q) => { onGuardar(a, q); setEditando(false); }} onCancelar={() => setEditando(false)} />
      ) : (
        <div className="flex gap-5">
          <button type="button" onClick={() => setEditando(true)} aria-label={`Editar ${a.nome}`} className={TEXTO_BOTAO}>Editar</button>
          <button type="button" onClick={() => onRemover(a, quantidade)} aria-label={`Remover ${a.nome}`} className={TEXTO_BOTAO}>Remover</button>
        </div>
      )}
    </li>
  );
}

export function Carteira({ ativos, erro }) {
  const itens = useCarteira();
  const metas = useMetas();
  const temFundo = itens.some((x) => x.id.startsWith("f:"));
  const [fundos, erroFundos] = useFundos(temFundo);
  const [aviso, setAviso] = useState(null); // { texto, desfazer }
  const [naoGuardou, setNaoGuardou] = useState(false);
  const porId = useMemo(() => new Map([...ativos, ...(fundos?.fundos ?? [])].map((a) => [a.id, a])), [ativos, fundos]);

  const dolar = porId.get("m:USD");

  function guardar(a, q, texto = `${a.nome}: ${comUnidade(a, q)} na carteira.`) {
    setNaoGuardou(!guardarAtivo(a.id, q));
    setAviso({ texto });
  }
  function remover(a, q) {
    setNaoGuardou(!removerAtivo(a.id));
    setAviso({ texto: `${a.nome} saiu da carteira.`, desfazer: () => guardar(a, q, `${a.nome} voltou para a carteira.`) });
  }
  function apagar() {
    const apagou = [apagarCarteira(), apagarMetas()];
    setNaoGuardou(apagou.includes(false));
    setAviso({ texto: metas ? "Carteira e metas apagadas deste navegador." : "Carteira apagada deste navegador." });
  }
  function importar(lido) {
    const guardou = [trocarCarteira(lido.itens), lido.metas ? guardarMetas(lido.metas) : apagarMetas()].every(Boolean);
    setNaoGuardou(!guardou);
    setAviso(null); // um "Desfazer" antigo mexeria na carteira nova
    return guardou;
  }
  /** Um ativo pode sair das listas ou ainda não ter chegado: ele continua na carteira, identificado pelo código. */
  const ativoDe = (id) => porId.get(id) ?? { id, tipo: TIPOS[id[0]], nome: id.slice(2), cod: id.slice(2), sigla: "F" };
  const carregando = (id) => (id.startsWith("f:") ? !fundos && !erroFundos : !ativos.length && !erro);

  return (
    <main className="max-w-[1440px] mx-auto px-4 md:px-8 py-8 md:py-10 flex flex-col gap-8 text-sm">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Minha carteira</h1>
        <p className="mt-2 text-base text-texto-2 max-w-[65ch]">
          Anote o que você já tem e veja quanto vale hoje. A lista e as metas ficam só neste navegador: nada é enviado para ninguém.
        </p>
      </div>
      {erro && <p role="alert" className="border border-queda text-queda rounded-lg px-5 py-3">Não foi possível carregar os preços ({erro}). Sua carteira continua guardada. Tente recarregar a página.</p>}
      {naoGuardou && <p role="alert" className="border border-queda text-queda rounded-lg px-5 py-3">Este navegador não deixou guardar a mudança, o que é comum na navegação privada. Ela vale só até você fechar a página.</p>}

      <div className="grid xl:grid-cols-[33rem_minmax(0,1fr)] gap-8 xl:gap-12 items-start">
        <Adicionar ativos={ativos} erro={erro} itens={itens} onGuardar={guardar} />
        <section aria-label="Seus ativos" className="min-w-0 flex flex-col gap-4">
          <h2 className="text-xl font-bold tracking-tight">Seus ativos</h2>
          <div role="status" className={aviso ? "rounded-lg bg-campo px-4 py-3 flex flex-wrap gap-x-4 gap-y-1 [overflow-wrap:anywhere]" : ""}>
            {aviso && <span>{aviso.texto}</span>}
            {aviso?.desfazer && <button type="button" onClick={aviso.desfazer} className="font-semibold underline underline-offset-4">Desfazer</button>}
          </div>
          {itens.length ? (
            <>
              <Lista itens={itens} ativoDe={ativoDe} dolar={dolar} carregando={carregando} onGuardar={guardar} onRemover={remover} />
              <Confirmar botao="Apagar tudo" pergunta={`Apagar todos os ativos ${metas ? "e as metas" : "da carteira"}? Não dá para desfazer.`} onSim={apagar} />
            </>
          ) : <p className="text-texto-2">Sua carteira está vazia. Busque um ativo e diga quanto você tem dele.</p>}
        </section>
      </div>

      <Metas metas={metas} onGuardar={(m) => setNaoGuardou(!guardarMetas(m))} onApagar={() => setNaoGuardou(!apagarMetas())}
        comparacao={metas && <CarteiraEMeta itens={itens} ativoDe={ativoDe} dolar={dolar} carregando={carregando} metas={metas} />} />
      {metas && <CarteiraESimulador itens={itens} ativoDe={ativoDe} dolar={dolar} metas={metas} />}
      <Copia itens={itens} metas={metas} onImportar={importar} />

      <footer className="border-t border-linha pt-5 text-xs leading-relaxed text-texto-3">
        Os preços vêm de fontes públicas e podem ter atraso ou erro. Criptomoedas têm preço em dólar, convertido para reais pela cotação do momento. O CoinView só faz a conta: não recomenda investimentos.
      </footer>
    </main>
  );
}
