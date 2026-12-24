import { useEffect, useState } from "react";
import { lerAnalise, lerSerie } from "./dados.js";
import { corDe, dataBR, INTERVALOS, moeda, num, sinalDe, variacao } from "./formato.js";
import { Grafico } from "./grafico.jsx";
import { Simbolo, Variacao } from "./pecas.jsx";

function textoRsi(rsi) {
  if (rsi == null) return "Sem dados suficientes.";
  if (rsi >= 70) return "Alto: subiu rápido demais e pode esfriar.";
  if (rsi <= 30) return "Baixo: caiu bastante e pode reagir.";
  return "Normal: sem exagero de compra ou venda.";
}
function textoMedia(preco, ma20) {
  if (ma20 == null) return "Sem dados suficientes.";
  return preco > ma20
    ? "O preço está acima da média recente (sinal positivo)."
    : "O preço está abaixo da média recente (sinal negativo).";
}
function textoVolume(vz) {
  if (vz == null) return "Sem dados.";
  if (vz > 1) return "Muita gente negociando: acima do normal.";
  if (vz < -1) return "Pouca negociação: abaixo do normal.";
  return "Movimento de negociação normal.";
}

function Indicador({ nome, valor, texto }) {
  return (
    <div className="py-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5">
      <dt className="font-medium">{nome}</dt>
      <dd className="font-semibold tabular-nums">{valor}</dd>
      <dd className="col-span-2 text-texto-2">{texto}</dd>
    </div>
  );
}

export function Explicacao({ a }) {
  const [ia, setIa] = useState(null);
  const [erro, setErro] = useState(null);
  useEffect(() => {
    let vivo = true;
    lerAnalise(a.ticker).then((d) => vivo && setIa(d)).catch((e) => vivo && setErro(e.message));
    return () => { vivo = false; };
  }, [a.ticker]);

  const partes = ia ? [["O que aconteceu", ia.resumo], ["O que os números mostram", ia.drivers], ["Pontos de atenção", ia.risco]] : [];
  return (
    <section className="min-w-0 text-[15px]">
      <h2 className="text-xl font-bold tracking-tight">Entenda: {a.nome}</h2>
      {erro && <p className="mt-3 text-queda">Ainda não há explicação para este ativo ({erro}).</p>}
      {!ia && !erro && <p className="mt-3 text-texto-3">Preparando explicação...</p>}
      <div className="mt-4 grid sm:grid-cols-3 gap-5 sm:gap-8">
      {partes.map(([titulo, texto]) => (
        <div key={titulo}>
          <h3 className="font-semibold">{titulo}</h3>
          <p className="mt-1 text-texto-2 leading-relaxed">{texto}</p>
        </div>
      ))}
      </div>
      {ia?.fonte === "ia" && <p className="mt-4 text-xs text-texto-3">Texto gerado por IA a partir dos números acima.</p>}
    </section>
  );
}

export function Detalhe({ a }) {
  const [intervalo, setIntervalo] = useState("1M");
  const [res, setRes] = useState({ chave: "", dados: null });
  const chave = `${a.ticker}|${intervalo}`;
  const serie = res.chave === chave ? res.dados : null; // null = carregando
  const m = (v) => moeda(v, a.moeda);

  useEffect(() => {
    let vivo = true;
    lerSerie(a.ticker, intervalo)
      .then((dados) => vivo && setRes({ chave, dados }))
      .catch(() => vivo && setRes({ chave, dados: [] }));
    return () => { vivo = false; };
  }, [a.ticker, intervalo, chave]);

  const periodo = variacao(serie);
  const closes = serie?.map((p) => p.close) ?? [];
  const s = sinalDe(a);

  return (
    <article className="border border-linha bg-painel rounded-2xl p-5 md:p-6 text-sm">
      <div className="flex items-center gap-3">
        <Simbolo a={a} grande />
        <div className="flex-1 min-w-0">
          <h2 className="text-xl font-bold tracking-tight">{a.nome}</h2>
          <p className={`font-medium ${corDe(s.lado)}`}>{s.texto}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="font-numero font-bold text-[2.125rem] leading-none tracking-tight">{m(a.preco)}</span>
        <Variacao v={a.var_pct} className="text-lg" />
      </div>
      {a.data && <p className="mt-2 text-texto-3">Fechamento de {dataBR(a.data)}</p>}

      <div className="mt-6 flex gap-5 border-b border-linha" role="group" aria-label="Período do gráfico">
        {Object.entries(INTERVALOS).map(([k, rotulo]) => (
          <button key={k} type="button" aria-pressed={k === intervalo} onClick={() => setIntervalo(k)}
            className={`py-2.5 -mb-px border-b-2 font-medium ${k === intervalo ? "border-destaque text-texto" : "border-transparent text-texto-3 hover:text-texto"}`}>
            {rotulo}
          </button>
        ))}
      </div>
      <div className="mt-5 h-60">
        {serie === null ? <div className="h-full grid place-items-center text-texto-3">Carregando...</div> : <Grafico serie={serie} m={m} />}
      </div>
      {periodo != null && (
        <>
          <div className="mt-2 mr-[6.5rem] flex justify-between text-xs text-texto-3 tabular-nums">
            <span>{dataBR(serie[0].t)}</span><span>{dataBR(serie.at(-1).t)}</span>
          </div>
          <p className="mt-4 text-texto-2 leading-relaxed">
            Nos últimos {INTERVALOS[intervalo]}, o preço <strong className={corDe(periodo)}>{periodo >= 0 ? "subiu" : "caiu"} {num(Math.abs(periodo))}%</strong>,
            {" "}entre {m(Math.min(...closes))} e {m(Math.max(...closes))}. As barras mostram quanto foi negociado por dia.
          </p>
        </>
      )}

      <details className="mt-6 pt-5 border-t border-linha">
        <summary className="cursor-pointer font-semibold">Indicadores técnicos</summary>
        <dl className="mt-2 divide-y divide-linha">
          <Indicador nome="Média dos últimos 20 dias" valor={m(a.ma20)} texto={textoMedia(a.preco, a.ma20)} />
          <Indicador nome="Média dos últimos 50 dias" valor={m(a.ma50)} texto="O preço médio de prazo maior, para comparar com o de hoje." />
          <Indicador nome="RSI (força da alta ou queda)" valor={num(a.rsi, 1)} texto={textoRsi(a.rsi)} />
          <Indicador nome="Volume de negociação" valor={`${a.vol_z > 0 ? "+" : ""}${num(a.vol_z)}`} texto={textoVolume(a.vol_z)} />
        </dl>
      </details>
    </article>
  );
}
