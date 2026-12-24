import { useMemo, useState } from "react";
import { moeda } from "./formato.js";
import { duracao, mesDaqui, PERGUNTAS, perfilDe, simular, sobraDoMes, tempo } from "./planejar.js";

const CHAVE = "planejar";
const VAZIO = { renda: "", essenciais: "", outros: "", parcela: "", divida: "", juros: "", guardado: "", aporte: "", objetivo: "", estavel: true, mesesDeReserva: 6 };

function lerSalvo() {
  try { return JSON.parse(localStorage.getItem(CHAVE)); } catch { return null; }
}
function salvar(dados) {
  try {
    if (dados) localStorage.setItem(CHAVE, JSON.stringify(dados));
    else localStorage.removeItem(CHAVE);
  } catch { /* navegação privada: só não lembra */ }
}

const reais = (v) => moeda(v, "BRL").replace(/,00$/, "");
// Aceita o jeito brasileiro: "1.500,50"
const numero = (s) => {
  const v = parseFloat(String(s).replace(/\./g, "").replace(",", "."));
  return Number.isFinite(v) ? v : 0;
};

function Campo({ rotulo, ajuda, valor, onValor, sufixo }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-medium">{rotulo}</span>
      <span className="flex items-center gap-2 h-11 px-3 rounded-lg bg-campo focus-within:outline focus-within:outline-2 focus-within:outline-destaque">
        {!sufixo && <span className="text-texto-3">R$</span>}
        <input inputMode="decimal" autoComplete="off" value={valor} onChange={(e) => onValor(e.target.value.replace(/[^\d.,]/g, ""))}
          placeholder="0" className="flex-1 min-w-0 bg-transparent text-base tabular-nums placeholder:text-texto-3 outline-none" />
        {sufixo && <span className="text-texto-3 whitespace-nowrap">{sufixo}</span>}
      </span>
      {ajuda && <span className="text-texto-2">{ajuda}</span>}
    </label>
  );
}

function Escolha({ rotulo, opcoes, valor, onValor }) {
  return (
    <div role="group" aria-label={rotulo} className="flex flex-col gap-1.5">
      <span className="font-medium">{rotulo}</span>
      <div className="flex flex-wrap gap-2">
        {opcoes.map(([v, texto]) => (
          <button key={texto} type="button" aria-pressed={v === valor} onClick={() => onValor(v)}
            className={`h-11 px-4 rounded-lg border font-medium ${v === valor ? "border-destaque bg-realce text-texto" : "border-linha text-texto-2 hover:text-texto"}`}>
            {texto}
          </button>
        ))}
      </div>
    </div>
  );
}

function Grupo({ titulo, children }) {
  return (
    <fieldset className="border-t border-linha pt-6 min-w-0">
      <legend className="float-left w-full mb-4 text-xl font-bold tracking-tight">{titulo}</legend>
      <div className="clear-both grid sm:grid-cols-2 gap-5">{children}</div>
    </fieldset>
  );
}

const ETAPAS = {
  divida: ["Quitar a dívida", "bg-queda"],
  reserva: ["Montar a reserva", "bg-destaque"],
  objetivo: ["Juntar para o objetivo", "bg-texto-3"],
};

/** O caminho em uma linha do tempo: cada trecho tem o tamanho dos meses que leva. */
function Caminho({ plano }) {
  const total = duracao(plano);
  const trechos = plano.etapas.reduce((lista, e) => {
    const inicio = lista.at(-1)?.fim ?? 0;
    return [...lista, { ...e, fim: e.fim ?? inicio, meses: Math.max(0, (e.fim ?? inicio) - inicio), sem: e.fim == null }];
  }, []);
  return (
    <div>
      {total > 0 && (
        <div aria-hidden="true">
          <div className="flex gap-1 h-3">
            {trechos.filter((t) => t.meses > 0).map((t) => <span key={t.id} className={`rounded-sm min-w-2 ${ETAPAS[t.id][1]}`} style={{ flexGrow: t.meses, flexBasis: 0 }} />)}
          </div>
          <div className="mt-2 flex justify-between text-xs text-texto-3"><span>hoje</span><span>{mesDaqui(total)}</span></div>
        </div>
      )}
      <ol className="mt-4 flex flex-col divide-y divide-linha">
        {trechos.map((t) => (
          <li key={t.id} className="py-3 grid grid-cols-[auto_1fr_auto] gap-x-3 items-baseline">
            <span aria-hidden="true" className={`w-2.5 h-2.5 rounded-full ${ETAPAS[t.id][1]}`} />
            <span className="font-semibold">{ETAPAS[t.id][0]}</span>
            <span className="font-semibold tabular-nums">{reais(t.valor)}</span>
            <span className="col-start-2 col-span-2 text-texto-2">
              {t.sem ? "Sem data com esses valores" : t.fim === 0 ? "Você já tem esse valor" : `Pronto em ${mesDaqui(t.fim)}, daqui a ${tempo(t.fim)}`}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Resultado({ d, sobra }) {
  if (!d.renda || !d.essenciais) {
    return <p className="text-texto-2">Preencha a renda e os gastos essenciais. O resultado aparece aqui, e muda conforme você escreve.</p>;
  }
  if (sobra < 0) {
    return (
      <>
        <h2 className="text-xl font-bold tracking-tight">Faltam {reais(-sobra)} por mês</h2>
        <p className="mt-2 text-texto-2 leading-relaxed">
          Os gastos passam da renda. Antes de guardar, é preciso fechar essa conta.
          {d.outros > 0 && (d.outros >= -sobra
            ? ` Os outros gastos somam ${reais(d.outros)}: cortar ${reais(-sobra)} deles já equilibra o mês.`
            : ` Mesmo cortando todos os outros gastos (${reais(d.outros)}), ainda faltariam ${reais(-sobra - d.outros)}: vale rever contas fixas e renegociar parcelas.`)}
        </p>
      </>
    );
  }
  const plano = simular(d), total = duracao(plano);
  const corte = Math.round(d.outros * 0.2);
  const comCorte = corte > 0 ? duracao(simular({ ...d, aporte: d.aporte + corte })) : null;
  const folga = sobra - d.aporte;
  return (
    <>
      <h2 className="text-xl font-bold tracking-tight">
        {plano.dividaCresce ? "A dívida cresce mais rápido do que você paga"
          : total == null ? "Defina quanto guardar por mês"
            : total === 0 ? "Sua reserva já está pronta" : `Seu plano termina em ${tempo(total)}`}
      </h2>
      <p className="mt-2 mb-5 text-texto-2 leading-relaxed">
        {plano.dividaCresce
          ? `Os juros do mês (${reais(d.divida * d.juros / 100)}) são maiores que os ${reais(plano.porMes)} que vão para ela. Procure o banco para renegociar ou trocar por uma dívida de juros menores.`
          : sobra === 0 ? "A conta fecha, mas não sobra nada para guardar."
            : `Sobram ${reais(sobra)} por mês. ${folga > 0.5 ? `Guardando ${reais(d.aporte)}, ainda ficam ${reais(folga)} de folga.` : "O plano usa tudo o que sobra: se apertar, guarde menos para conseguir manter."}`}
      </p>
      <Caminho plano={plano} />
      {plano.juros > 0 && total != null && <p className="mt-3 text-texto-2">Até quitar, a dívida ainda cobra {reais(Math.round(plano.juros))} de juros.</p>}
      {total > 0 && comCorte != null && comCorte < total && (
        <p className="mt-4 rounded-lg bg-campo px-4 py-3 leading-relaxed">
          Cortando {reais(corte)} dos outros gastos e guardando esse valor, você termina <strong>{tempo(total - comCorte)} antes</strong>.
        </p>
      )}
      <p className="mt-4 text-xs text-texto-3 leading-relaxed">As contas não incluem rendimento nem inflação.</p>
    </>
  );
}

const PERFIS = {
  conservador: ["Conservador", "Você prefere segurança e poder usar o dinheiro logo. Ver o valor cair incomoda mais do que ganhar menos."],
  moderado: ["Moderado", "Você aceita alguma oscilação em troca de um ganho possivelmente maior, desde que boa parte continue segura."],
  arrojado: ["Arrojado", "Você tem prazo longo e tolera quedas grandes no caminho. Isso não torna as perdas menores, nem garante ganho."],
};

function Questionario({ respostas, onResposta }) {
  const perfil = perfilDe(respostas);
  const faltam = PERGUNTAS.filter((p) => respostas[p.id] == null).length;
  return (
    <div className="grid xl:grid-cols-[minmax(0,1fr)_33rem] gap-8 items-start">
      <div className="flex flex-col gap-7">
        {PERGUNTAS.map((p) => (
          <fieldset key={p.id} className="min-w-0">
            <legend className="font-semibold text-[15px]">{p.texto}</legend>
            <div className="mt-2.5 grid sm:grid-cols-3 gap-2">
              {p.opcoes.map((o, i) => (
                <label key={o} className={`flex items-center px-4 py-3 rounded-lg border cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-destaque ${respostas[p.id] === i ? "border-destaque bg-realce" : "border-linha text-texto-2 hover:text-texto"}`}>
                  <input type="radio" name={p.id} checked={respostas[p.id] === i} onChange={() => onResposta(p.id, i)} className="sr-only" />
                  {o}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <div aria-live="polite" className="border border-linha bg-painel rounded-2xl p-5 md:p-6 xl:sticky xl:top-20">
        {perfil ? (
          <>
            <h3 className="text-xl font-bold tracking-tight">{PERFIS[perfil][0]}</h3>
            <p className="mt-2 text-texto-2 leading-relaxed">{PERFIS[perfil][1]}</p>
            <p className="mt-4 text-texto-2 leading-relaxed">
              Este teste serve para você se conhecer. O perfil que vale para investir é o que o seu banco ou corretora calcula, com as regras da CVM.
            </p>
          </>
        ) : (
          <p className="text-texto-2">{faltam === PERGUNTAS.length ? "Responda às 5 perguntas para ver o seu perfil." : `${faltam === 1 ? "Falta 1 pergunta" : `Faltam ${faltam} perguntas`} para ver o seu perfil.`}</p>
        )}
      </div>
    </div>
  );
}

// Igual para todo mundo, de propósito: informação sobre cada tipo, e não indicação para um perfil.
const TIPOS = [
  ["Poupança e CDB", "Quase nada", "Se o banco quebrar, o FGC cobre até R$ 250 mil por pessoa em cada instituição. O CDB pode ter prazo para resgate."],
  ["Fundos de renda fixa", "Pouco", "Não têm FGC. Cobram taxa, e o fundo pode perder se uma empresa que ele financiou não pagar."],
  ["Tesouro Direto", "Pouco a médio", "O governo garante o pagamento. Vendendo antes do vencimento, alguns títulos podem dar prejuízo."],
  ["Fundos imobiliários", "Médio", "A cota sobe e desce na bolsa, e a renda mensal pode diminuir."],
  ["Ações e ETFs", "Muito", "Podem passar anos em queda. Uma empresa pode quebrar."],
  ["Criptomoedas", "Extremo", "Quedas de mais da metade já aconteceram várias vezes. Não há garantia nem quem responda por perdas."],
  ["Memecoins", "Extremo", "Podem perder quase tudo em dias."],
];
const NIVEL = { "Quase nada": 1, Pouco: 2, "Pouco a médio": 2.5, "Médio": 3, Muito: 4, Extremo: 5 };

function Riscos() {
  return (
    <ul className="border-t border-linha">
      {TIPOS.map(([nome, oscila, risco]) => (
        <li key={nome} className="py-4 border-b border-linha grid gap-x-8 gap-y-2 md:grid-cols-[14rem_13rem_1fr] md:items-center">
          <span className="font-semibold text-[15px]">{nome}</span>
          <span className="flex items-center gap-3 text-texto-2">
            <span aria-hidden="true" className="w-20 h-2 rounded-sm bg-campo overflow-hidden flex-none"><span className="block h-full bg-texto-3" style={{ width: `${NIVEL[oscila] * 20}%` }} /></span>
            <span><span className="sr-only">Quanto oscila: </span>{oscila}</span>
          </span>
          <span className="text-texto-2 leading-relaxed">{risco}</span>
        </li>
      ))}
    </ul>
  );
}

export function Planejar() {
  const [inicial] = useState(lerSalvo);
  const [f, setF] = useState({ ...VAZIO, ...inicial?.f });
  const [respostas, setRespostas] = useState(inicial?.respostas ?? {});
  const [lembrar, setLembrar] = useState(!!inicial);

  function mudar(novoF, novasRespostas = respostas, guardar = lembrar) {
    setF(novoF);
    setRespostas(novasRespostas);
    setLembrar(guardar);
    salvar(guardar ? { f: novoF, respostas: novasRespostas } : null);
  }
  const campo = (k) => ({ valor: f[k], onValor: (v) => mudar({ ...f, [k]: v }) });

  const base = useMemo(() => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, typeof v === "string" ? numero(v) : v])), [f]);
  const sobra = sobraDoMes(base);
  // Em branco, o plano usa tudo o que sobra; nunca mais do que isso.
  const aporte = Math.min(f.aporte === "" ? Infinity : base.aporte, Math.max(0, sobra));
  const d = { ...base, aporte };
  const passou = f.aporte !== "" && base.aporte > sobra && sobra >= 0;

  return (
    <main className="max-w-[1440px] mx-auto px-4 md:px-8 py-8 md:py-10 flex flex-col gap-14 text-sm">
      <section aria-label="Plano">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Planeje antes de investir</h1>
        <p className="mt-2 text-base text-texto-2 max-w-[65ch]">
          Veja quanto sobra, quando a sua reserva fica pronta e o que muda se você cortar gastos. Suas respostas não saem deste navegador.
        </p>
        <div className="mt-8 grid xl:grid-cols-[minmax(0,1fr)_33rem] gap-8 items-start">
          <form onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-8 min-w-0">
            <Grupo titulo="Seu mês">
              <Campo rotulo="Quanto você recebe" ajuda="O valor que cai na conta, já com descontos." {...campo("renda")} />
              <Escolha rotulo="Sua renda é" opcoes={[[true, "Estável"], [false, "Variável"]]} valor={f.estavel}
                onValor={(v) => mudar({ ...f, estavel: v, mesesDeReserva: v ? 6 : 12 })} />
              <Campo rotulo="Gastos essenciais" ajuda="Moradia, comida, contas, transporte e saúde." {...campo("essenciais")} />
              <Campo rotulo="Outros gastos" ajuda="Lazer, assinaturas, roupas e delivery." {...campo("outros")} />
            </Grupo>
            <Grupo titulo="Dívidas">
              <Campo rotulo="Quanto você deve hoje" ajuda="Cartão, cheque especial e empréstimos. Sem dívida, deixe em branco." {...campo("divida")} />
              {base.divida > 0 && (
                <>
                  <Campo rotulo="Parcela por mês" {...campo("parcela")} />
                  <Campo rotulo="Juros da dívida" ajuda="Está na fatura ou no contrato." sufixo="% ao mês" {...campo("juros")} />
                </>
              )}
            </Grupo>
            <Grupo titulo="Seu plano">
              <Campo rotulo="Quanto você já tem guardado" {...campo("guardado")} />
              <Campo rotulo="Quanto quer guardar por mês" {...campo("aporte")}
                ajuda={passou ? `Só sobram ${reais(sobra)} por mês, então o plano usa esse valor.` : sobra > 0 ? `Em branco, o plano usa os ${reais(sobra)} que sobram.` : null} />
              <Escolha rotulo="Reserva para cobrir" opcoes={[[3, "3 meses"], [6, "6 meses"], [12, "12 meses"]]} valor={f.mesesDeReserva}
                onValor={(v) => mudar({ ...f, mesesDeReserva: v })} />
              <Campo rotulo="Algum objetivo depois da reserva?" ajuda="O valor de uma viagem, um curso ou uma entrada. É opcional." {...campo("objetivo")} />
            </Grupo>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-linha pt-5">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={lembrar} onChange={(e) => mudar(f, respostas, e.target.checked)} className="w-4 h-4 accent-[rgb(var(--destaque))]" />
                Lembrar minhas respostas neste navegador
              </label>
              <button type="button" onClick={() => mudar(VAZIO, {}, false)} className="font-semibold underline underline-offset-4">Apagar tudo</button>
            </div>
          </form>
          <div aria-live="polite" className="border border-linha bg-painel rounded-2xl p-5 md:p-6 xl:sticky xl:top-20">
            <Resultado d={d} sobra={sobra} />
          </div>
        </div>
      </section>

      <section aria-label="Reserva" className="max-w-[75ch]">
        <h2 className="text-2xl font-bold tracking-tight">Para que serve a reserva</h2>
        <p className="mt-3 text-[15px] text-texto-2 leading-relaxed">
          É o dinheiro que paga os gastos essenciais se a renda parar ou surgir um imprevisto. Quem tem renda estável costuma guardar de 3 a 6 meses de gastos;
          quem tem renda variável, de 6 a 12. Ela precisa estar em um lugar de onde dê para sacar no mesmo dia e que não perca valor de um dia para o outro.
        </p>
      </section>

      <section aria-label="Perfil">
        <h2 className="text-2xl font-bold tracking-tight">Qual é o seu perfil de investidor</h2>
        <p className="mt-2 mb-7 text-[15px] text-texto-2">Quanto risco combina com o seu prazo e com o seu jeito.</p>
        <Questionario respostas={respostas} onResposta={(id, i) => mudar(f, { ...respostas, [id]: i })} />
      </section>

      <section aria-label="Tipos de investimento">
        <h2 className="text-2xl font-bold tracking-tight">Quanto cada tipo oscila</h2>
        <p className="mt-2 mb-6 text-[15px] text-texto-2 max-w-[65ch]">Esta lista é igual para todos os perfis. Ela explica os riscos e não indica onde investir.</p>
        <Riscos />
      </section>

      <footer className="border-t border-linha pt-5 text-xs leading-relaxed text-texto-3">
        Conteúdo educativo. O CoinView não é registrado na CVM e não recomenda investimentos. Para uma orientação pessoal, procure um{" "}
        <a className="underline" href="https://www.gov.br/investidor">profissional registrado na CVM</a>.
      </footer>
    </main>
  );
}
