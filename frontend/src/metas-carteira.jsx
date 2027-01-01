import { useId, useRef, useState } from "react";
import { ABAS } from "./categorias.js";
import { calcularDesvios, textoDoDesvio } from "./desvio.js";
import { CAIXA, ENTRADA, PRINCIPAL, SECUNDARIO, TEXTO_BOTAO } from "./estilos.js";
import { moeda } from "./formato.js";
import { faltaPara100, lerPorcentagem, textoDaPorcentagem, TIPOS } from "./metas.js";
import { Confirmar } from "./pecas.jsx";

const AJUDA = {
  CRIPTO: "Inclui memecoins.",
  MOEDA: "Dólar, euro e outras. Inclui ouro e prata.",
  FII: "Os FIIs, vendidos na bolsa.",
  ETF: "Fundos da bolsa que copiam um índice.",
  OUTRO: "Fundos da bolsa ligados ao agronegócio e a obras.",
  FUNDO: "Os de bancos e corretoras, de renda fixa, ações e outros.",
};

function textoDaSoma(falta) {
  const soma = `Soma: ${textoDaPorcentagem(100 - falta)}%.`;
  if (falta === 0) return `${soma} Tudo certo.`;
  return falta > 0 ? `${soma} ${falta < 2 ? "Falta" : "Faltam"} ${textoDaPorcentagem(falta)}% para 100%.` : `${soma} Passou ${textoDaPorcentagem(-falta)}% de 100%.`;
}

/** Um campo por tipo. Começa em branco de propósito: um número pronto pareceria uma sugestão do site. */
function Formulario({ metas, onGuardar, onCancelar }) {
  const [textos, setTextos] = useState(() => Object.fromEntries(TIPOS.map((t) => [t, metas?.[t] ? textoDaPorcentagem(metas[t]) : ""])));
  const [tentou, setTentou] = useState(false);
  const campos = useRef({});
  const id = useId();
  const lidas = Object.fromEntries(TIPOS.map((t) => [t, lerPorcentagem(textos[t])]));
  const errado = TIPOS.find((t) => lidas[t] == null);
  const falta = errado ? null : faltaPara100(lidas);

  function enviar(e) {
    e.preventDefault();
    if (falta === 0) return onGuardar(lidas);
    setTentou(true);
    if (errado) campos.current[errado].focus();
  }
  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-6">
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {TIPOS.map((t, i) => (
          <div key={t} className="flex flex-col gap-1.5 min-w-0">
            <label htmlFor={`${id}-${t}`} className="font-medium">{ABAS[t].nome}</label>
            <span className={CAIXA}>
              <input ref={(el) => { campos.current[t] = el; }} id={`${id}-${t}`} autoFocus={i === 0} inputMode="decimal" autoComplete="off" maxLength={10} placeholder="0"
                value={textos[t]} onChange={(e) => { setTextos({ ...textos, [t]: e.target.value }); setTentou(false); }}
                aria-invalid={lidas[t] == null} aria-describedby={`${id}-${t}-ajuda`} className={`${ENTRADA} tabular-nums`} />
              <span aria-hidden="true">%</span>
            </span>
            <span id={`${id}-${t}-ajuda`} className={`leading-relaxed ${lidas[t] == null ? "text-queda" : "text-texto-2"}`}>
              {lidas[t] == null ? "Escreva um número de 0 a 100, como 25 ou 12,5." : AJUDA[t]}
            </span>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-1 text-base">
        <p role="status" className="font-semibold tabular-nums">{errado ? "Corrija o campo com aviso para ver a soma." : textoDaSoma(falta)}</p>
        {tentou && <p role="alert" className="text-sm text-queda">As metas não foram guardadas. {errado ? "Um dos campos não é uma porcentagem." : "Elas precisam somar 100%."}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={PRINCIPAL}>Guardar metas</button>
        <button type="button" onClick={onCancelar} className={SECUNDARIO}>Cancelar</button>
      </div>
    </form>
  );
}

function Definidas({ metas }) {
  return (
    <ul className="border-t border-linha max-w-[42rem]">
      {TIPOS.filter((t) => metas[t]).map((t) => (
        <li key={t} className="py-3 border-b border-linha grid grid-cols-[1fr_auto] gap-x-4 gap-y-2">
          <span className="font-semibold text-[15px]">{ABAS[t].nome}</span>
          <span className="font-semibold text-[15px] tabular-nums">{textoDaPorcentagem(metas[t])}%</span>
          <span aria-hidden="true" className="col-span-2 h-2 rounded-sm bg-campo overflow-hidden"><span className="block h-full bg-texto-3" style={{ width: `${metas[t]}%` }} /></span>
        </li>
      ))}
    </ul>
  );
}

/** A barra vai até a parte do tipo na carteira, e o traço marca a meta. Sem verde nem vermelho: estar acima ou abaixo não é bom nem ruim. */
export function Barra({ atual, meta }) {
  return (
    <span aria-hidden="true" className="relative my-1 h-2 rounded-sm bg-campo">
      <span className="block h-full rounded-sm bg-texto-3" style={{ width: `${atual}%` }} />
      <span className="absolute -inset-y-1 w-[3px] -translate-x-1/2 bg-destaque" style={{ left: `${meta}%` }} />
    </span>
  );
}

function Desvio({ tipo, valor, atual, meta, valorDaMeta, desvio }) {
  return (
    <li className="py-4 border-b border-linha flex flex-col gap-2">
      <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[15px]">
        <span className="font-semibold">{ABAS[tipo].nome}</span>
        <span className="font-semibold tabular-nums">{textoDoDesvio(desvio)}</span>
      </span>
      <Barra atual={atual} meta={meta} />
      <span className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-texto-2 tabular-nums">
        <span>Hoje: {valor > 0 && atual === 0 ? "menos de 0,01" : textoDaPorcentagem(atual)}% ({moeda(valor, "BRL")})</span>
        <span>Meta: {textoDaPorcentagem(meta)}% ({moeda(valorDaMeta, "BRL")})</span>
      </span>
    </li>
  );
}

/** As metas ao lado da carteira de hoje. Sem o valor de todos os ativos, mostra só as metas e diz por quê. */
export function Comparacao({ ativos, metas, carregando }) {
  const desvios = calcularDesvios(ativos, metas);
  if (!desvios) {
    return (
      <>
        <p className="text-texto-2 leading-relaxed max-w-[75ch]">
          {!ativos.length ? "Adicione os seus ativos para comparar a carteira com a meta."
            : carregando ? "Carregando os preços para comparar com a carteira..."
              : "Não dá para comparar com a carteira agora: falta o preço de um ativo ou a cotação do dólar. O aviso em Seus ativos diz qual."}
        </p>
        <Definidas metas={metas} />
      </>
    );
  }
  const total = desvios.reduce((s, x) => s + x.valor, 0);
  return (
    <>
      <p className="text-texto-2 leading-relaxed max-w-[75ch]">
        A barra mostra quanto cada tipo pesa na sua carteira hoje, e o traço marca a sua meta. A distância entre os dois é contada em pontos. Um ponto é 1% da carteira, que hoje dá {moeda(total / 100, "BRL")}.
      </p>
      <ul className="border-t border-linha max-w-[42rem]">{desvios.map((x) => <Desvio key={x.tipo} {...x} />)}</ul>
      <p className="text-texto-2 leading-relaxed max-w-[75ch]">
        Os preços mudam todo dia, então a distância muda mesmo sem você mexer em nada. Isto é só uma conta, não um aviso para comprar ou vender.
      </p>
    </>
  );
}

/** Quanto a pessoa quer ter em cada tipo de investimento. O site guarda, confere a soma e compara com a carteira, mas não sugere números. */
export function Metas({ metas, comparacao, onGuardar, onApagar }) {
  const [editando, setEditando] = useState(false);
  return (
    <section aria-label="Suas metas" className="border-t border-linha pt-8 min-w-0 flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Suas metas</h2>
        <p className="mt-2 text-texto-2 leading-relaxed max-w-[75ch]">
          A meta é quanto da carteira você quer ter em cada tipo de investimento. Quem decide os números é você: o CoinView não sugere metas, só confere se elas somam 100% e compara com a sua carteira.
        </p>
      </div>
      {editando ? (
        <Formulario metas={metas} onGuardar={(m) => { onGuardar(m); setEditando(false); }} onCancelar={() => setEditando(false)} />
      ) : metas ? (
        <>
          {comparacao}
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <button type="button" onClick={() => setEditando(true)} className={TEXTO_BOTAO}>Editar metas</button>
            <Confirmar botao="Apagar metas" pergunta="Apagar as suas metas? Não dá para desfazer." onSim={onApagar} />
          </div>
        </>
      ) : (
        <>
          <p className="text-texto-2">Você ainda não definiu metas.</p>
          <button type="button" onClick={() => setEditando(true)} className={`${SECUNDARIO} self-start`}>Definir metas</button>
        </>
      )}
    </section>
  );
}
