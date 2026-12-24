import { useEffect, useState } from "react";
import { lerTextoDaIA } from "./dados.js";
import { corDe, curto, dataBR, dataHora, moeda, num, quando, SINAIS, variacao } from "./formato.js";
import { Grafico } from "./grafico.jsx";
import { lerDiario, lerPeriodo, periodoInicial, PERIODOS, periodosDe } from "./historico.js";
import { calcular, diasFechados } from "./indicadores.js";
import { hashDe } from "./endereco.js";
import { DiaVivo, Estrela, Icone, Simbolo } from "./pecas.jsx";
import { useEstado, usePreco } from "./vivo.js";

function textoRsi(rsi) {
  if (rsi == null) return "Sem dados suficientes.";
  if (rsi >= 70) return "Alto: subiu rápido demais e pode esfriar.";
  if (rsi <= 30) return "Baixo: caiu bastante e pode reagir.";
  return "Normal: sem exagero de compra ou venda.";
}
function textoVolume(vz) {
  if (vz > 1) return "Muita gente negociando: acima do normal.";
  if (vz < -1) return "Pouca negociação: abaixo do normal.";
  return "Movimento de negociação normal.";
}
const lado = (preco, media) => (preco > media ? "acima" : "abaixo");

const RISCOS = {
  MEME: "Memecoins costumam não ter um projeto por trás: o preço depende da popularidade e pode cair quase a zero.",
  CRIPTO: "Criptomoedas oscilam muito, inclusive de madrugada e no fim de semana.",
  MOEDA: "O câmbio reage a juros e política nos dois países. Em viagens e no cartão, a cotação cobrada é mais alta que esta.",
  FII: "O preço da cota varia e a renda mensal não é garantida.",
  ETF: "Um ETF acompanha o índice que copia: se o índice cai, ele cai junto.",
  OUTRO: "O resultado depende da saúde das empresas e dos projetos que o fundo financia.",
  FUNDO: "Ganho passado não garante ganho futuro. Antes de investir, veja a taxa cobrada e o prazo para resgatar.",
};

function explicar(a, dia, ind) {
  const movimento = dia == null ? "não tem variação calculada para o último dia"
    : Math.abs(dia) < 0.005 ? "ficou estável no último dia" : `${dia > 0 ? "subiu" : "caiu"} ${num(Math.abs(dia))}% no último dia`;
  const exagero = ind?.rsi >= 70 ? "Subiu rápido nas últimas semanas, e altas assim podem esfriar. "
    : ind?.rsi <= 30 ? "Caiu bastante nas últimas semanas, e isso não significa que já parou de cair. " : "";
  let numeros = "Ainda não há histórico suficiente para comparar.";
  if (a.tipo === "fundo" && a.ano != null) numeros = `Em 12 meses, a cota ${a.ano >= 0 ? "rendeu" : "perdeu"} ${num(Math.abs(a.ano))}%. O fundo tem ${a.cotistas.toLocaleString("pt-BR")} ${a.cotistas === 1 ? "investidor" : "investidores"}.`;
  else if (ind) numeros = `O preço está ${lado(ind.ultimo, ind.ma20)} da média dos últimos 20 dias${ind.ma50 ? ` e ${lado(ind.ultimo, ind.ma50)} da média de 50` : ""}.`;
  return { resumo: `${a.nome} ${movimento}.`, drivers: numeros, risco: exagero + RISCOS[a.meme ? "MEME" : a.cat] };
}

/** Indicadores dos dias já fechados; undefined enquanto carrega, null se não der para calcular. */
function useIndicadores(a) {
  const [ind, setInd] = useState(a.tipo === "fundo" ? null : undefined);
  useEffect(() => {
    if (a.tipo === "fundo") return; // a cota é semanal no nosso histórico
    let vivo = true;
    lerDiario(a).then((s) => {
      const dias = diasFechados(a, s), r = calcular(dias);
      if (vivo) setInd(r && { ...r, ultimo: dias.at(-1).close });
    }).catch(() => vivo && setInd(null));
    return () => { vivo = false; };
  }, [a]);
  return ind;
}

function Explicacao({ a }) {
  const { dia } = usePreco(a);
  const ind = useIndicadores(a);
  const [ia, setIa] = useState(null);
  useEffect(() => {
    let vivo = true;
    lerTextoDaIA(a.id).then((t) => vivo && setIa(t)).catch(() => {});
    return () => { vivo = false; };
  }, [a.id]);

  const texto = ia ?? explicar(a, dia, ind);
  const partes = [["O que aconteceu", texto.resumo], ["O que os números mostram", ind === undefined && !ia ? "Calculando..." : texto.drivers], ["Pontos de atenção", texto.risco]];
  return (
    <div className="mt-6 pt-6 border-t border-linha">
      <div className="flex flex-col gap-4">
        {partes.map(([titulo, t]) => (
          <div key={titulo}>
            <h3 className="font-semibold">{titulo}</h3>
            <p className="mt-1 text-texto-2 leading-relaxed">{t}</p>
          </div>
        ))}
      </div>
      {ia && <p className="mt-4 text-xs text-texto-3">Texto gerado por IA a partir dos números do último fechamento.</p>}
    </div>
  );
}

function Item({ nome, valor, texto }) {
  return (
    <div className="py-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5">
      <dt className="font-medium">{nome}</dt>
      <dd className="font-semibold tabular-nums text-right">{valor}</dd>
      {texto && <dd className="col-span-2 text-texto-2">{texto}</dd>}
    </div>
  );
}

function deQuando(a, estado, quandoFoi) {
  if (a.tipo === "fundo") return `Cota de ${dataBR(quandoFoi.diaDosFundos)}, publicada pela CVM`;
  if (a.tipo === "bolsa") return "Bolsa brasileira, com cerca de 30 minutos de atraso";
  if (a.tipo === "moeda") return a.aoVivo ? "Atualiza a cada minuto em dias úteis" : "Taxa do dia, de bancos centrais";
  if (a.par && estado === "aovivo") return "Preço ao vivo";
  return quandoFoi.cripto ? `Preço de ${dataHora(quandoFoi.cripto)}` : "Último preço salvo";
}

function CopiarLink({ a }) {
  const [copiado, setCopiado] = useState(false);
  async function copiar() {
    const url = location.href.split("#")[0] + hashDe(a);
    try { await navigator.clipboard.writeText(url); }
    catch { prompt("Copie o link:", url); return; }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  }
  return (
    <button type="button" onClick={copiar} aria-label={`Copiar link de ${a.nome}`} title="Copiar link" className="relative grid place-items-center w-10 h-10 flex-none rounded-lg text-texto-3 hover:text-texto hover:bg-campo">
      <Icone nome="link" />
      <span role="status" className={copiado ? "absolute top-full right-0 mt-1 z-10 px-2.5 py-1.5 rounded-md bg-texto text-fundo text-xs whitespace-nowrap" : "sr-only"}>{copiado ? "Link copiado" : ""}</span>
    </button>
  );
}

export function Detalhe({ a, dolar, quandoFoi }) {
  const [periodo, setPeriodo] = useState(periodoInicial(a));
  const [res, setRes] = useState({ chave: "", dados: null });
  const atual = usePreco(a), usd = usePreco(dolar ?? a);
  const estado = useEstado();
  const ind = useIndicadores(a);
  const chave = `${a.id}|${periodo}`;
  const serie = res.chave === chave ? res.dados : null; // null = carregando
  const m = (v) => moeda(v, a.moeda);

  useEffect(() => {
    let vivo = true;
    lerPeriodo(a, periodo)
      .then((dados) => vivo && setRes({ chave, dados }))
      .catch(() => vivo && setRes({ chave, dados: [], falhou: true }));
    return () => { vivo = false; };
  }, [a, periodo, chave]);

  const mudou = variacao(serie);
  const closes = serie?.map((p) => p.close) ?? [];
  const temVolume = serie?.some((p) => p.volume > 0);
  const s = ind && SINAIS[ind.sinal];

  return (
    <article className="border border-linha bg-painel rounded-2xl p-5 md:p-6 text-sm">
      <div className="flex items-center gap-3">
        <Simbolo a={a} grande />
        <div className="flex-1 min-w-0">
          <h2 className="text-xl font-bold tracking-tight [overflow-wrap:anywhere]">{a.nome}</h2>
          <p className={`font-medium ${s ? corDe(s.lado) : "text-texto-2"}`}>{s ? s.texto : a.classe ?? a.cod}</p>
        </div>
        <div className="flex self-start -mr-2">
          <CopiarLink a={a} />
          <Estrela a={a} className="w-10 h-10 hover:bg-campo" />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="font-numero font-bold text-[2.125rem] leading-none tracking-tight">{m(atual.preco)}</span>
        <DiaVivo a={a} className="text-lg" />
      </div>
      {a.moeda === "USD" && dolar && <p className="mt-2 text-texto-2">Cerca de {moeda(atual.preco * usd.preco, "BRL")}</p>}
      <p className="mt-2 text-texto-3">{deQuando(a, estado, quandoFoi)}</p>

      <div className="mt-6 flex justify-between sm:justify-start gap-x-2 min-[360px]:gap-x-3 sm:gap-x-5 border-b border-linha" role="group" aria-label="Período do gráfico">
        {periodosDe(a).map((k) => (
          <button key={k} type="button" aria-pressed={k === periodo} onClick={() => setPeriodo(k)}
            className={`py-2.5 -mb-px border-b-2 font-medium whitespace-nowrap max-[359px]:text-xs ${k === periodo ? "border-destaque text-texto" : "border-transparent text-texto-3 hover:text-texto"}`}>
            {PERIODOS[k].rotulo}
          </button>
        ))}
      </div>
      <div className="mt-5 h-60">
        {serie === null ? <div className="h-full grid place-items-center text-texto-3">Carregando...</div>
          : res.falhou ? <div className="h-full grid place-items-center text-center text-texto-2">O gráfico não carregou. Espere um minuto e escolha o período de novo.</div>
          : <Grafico serie={serie} m={m} />}
      </div>
      {mudou != null && (
        <>
          <div className="mt-2 mr-[6.5rem] flex justify-between text-xs text-texto-3 tabular-nums">
            <span>{quando(serie[0].t)}</span><span>{quando(serie.at(-1).t)}</span>
          </div>
          <p className="mt-4 text-texto-2 leading-relaxed">
            {PERIODOS[periodo].frase}, {a.tipo === "fundo" ? "a cota" : "o preço"} <strong className={corDe(mudou)}>{mudou >= 0 ? "subiu" : "caiu"} {num(Math.abs(mudou))}%</strong>,
            {" "}entre {m(Math.min(...closes))} e {m(Math.max(...closes))}.{temVolume && " As barras mostram quanto foi negociado."}
          </p>
        </>
      )}

      <Explicacao a={a} />

      <details className="mt-6 pt-5 border-t border-linha">
        <summary className="cursor-pointer font-semibold">{a.tipo === "fundo" ? "Dados do fundo" : "Mais números"}</summary>
        <dl className="mt-2 divide-y divide-linha">
          {a.tipo === "cripto" && <Item nome="Valor de mercado" valor={curto(a.tam, "USD")} texto="Preço vezes a quantidade de moedas que existe." />}
          {a.tipo === "bolsa" && <Item nome="Negociado no dia" valor={curto(a.tam, "BRL")} />}
          {a.tipo === "fundo" && (
            <>
              <Item nome="Patrimônio" valor={curto(a.tam, "BRL")} texto="Todo o dinheiro que os investidores têm no fundo." />
              <Item nome="Investidores" valor={a.cotistas.toLocaleString("pt-BR")} />
              <Item nome="CNPJ" valor={a.cod} />
            </>
          )}
          {ind && (
            <>
              <Item nome="Média dos últimos 20 dias" valor={m(ind.ma20)} texto={`O último fechamento está ${lado(ind.ultimo, ind.ma20)} dela.`} />
              {ind.ma50 && <Item nome="Média dos últimos 50 dias" valor={m(ind.ma50)} texto="O preço médio de prazo maior, para comparar com o de hoje." />}
              <Item nome="RSI (força da alta ou queda)" valor={num(ind.rsi, 1)} texto={textoRsi(ind.rsi)} />
              {ind.volZ != null && <Item nome="Volume de negociação" valor={`${ind.volZ > 0 ? "+" : ""}${num(ind.volZ)}`} texto={textoVolume(ind.volZ)} />}
            </>
          )}
        </dl>
      </details>
    </article>
  );
}
