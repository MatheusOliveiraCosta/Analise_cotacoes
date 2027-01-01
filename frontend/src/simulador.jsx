import { useId, useState } from "react";
import { lerDinheiro, simularAporte } from "./aporte.js";
import { ABAS } from "./categorias.js";
import { calcularDesvios } from "./desvio.js";
import { CAIXA, ENTRADA } from "./estilos.js";
import { moeda } from "./formato.js";
import { Barra } from "./metas-carteira.jsx";
import { textoDaPorcentagem } from "./metas.js";

const SITUACAO = {
  igual: "a carteira fica igual à sua meta.",
  perto: "a carteira chega mais perto da sua meta, mas ainda não fica igual a ela.",
  quase: "as porcentagens quase não mudam: o valor é pequeno perto do total da carteira.",
};

function Tipo({ tipo, recebe, antes, depois, meta }) {
  return (
    <li className="py-4 border-b border-linha flex flex-col gap-2">
      <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[15px]">
        <span className="font-semibold">{ABAS[tipo].nome}</span>
        <span className={`tabular-nums ${recebe > 0 ? "font-semibold" : "text-texto-2"}`}>{recebe > 0 ? `Recebe ${moeda(recebe, "BRL")}` : "Não recebe nada"}</span>
      </span>
      <Barra atual={depois} meta={meta} />
      <span className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-texto-2 tabular-nums">
        <span>De {textoDaPorcentagem(antes)}% para {textoDaPorcentagem(depois)}%</span>
        <span>Meta: {textoDaPorcentagem(meta)}%</span>
      </span>
    </li>
  );
}

/** "Se eu colocar R$ X, como chego mais perto da minha meta?" Só aparece quando dá para comparar a carteira com a meta. */
export function Simulador({ ativos, metas }) {
  const [texto, setTexto] = useState("");
  const id = useId();
  if (!calcularDesvios(ativos, metas)) return null;
  const aporte = lerDinheiro(texto);
  const resultado = simularAporte(ativos, metas, aporte);
  const invalido = texto.trim() !== "" && !resultado;
  return (
    <section aria-label="Simulador" className="border-t border-linha pt-8 min-w-0 flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-bold tracking-tight">E se eu colocar mais dinheiro?</h2>
        <p className="mt-2 text-texto-2 leading-relaxed max-w-[75ch]">
          Escreva um valor para ver como ele seria dividido para a carteira chegar mais perto da meta que você definiu, sem vender nada. É só uma simulação: nada muda na sua carteira.
        </p>
      </div>
      <div className="flex flex-col gap-1.5 max-w-[20rem]">
        <label htmlFor={id} className="font-medium">Quanto você colocaria?</label>
        <span className={CAIXA}>
          <span aria-hidden="true">R$</span>
          <input id={id} inputMode="decimal" autoComplete="off" maxLength={20} placeholder="0" value={texto} onChange={(e) => setTexto(e.target.value)}
            aria-invalid={invalido} aria-describedby={`${id}-ajuda`} className={`${ENTRADA} tabular-nums`} />
        </span>
        <span id={`${id}-ajuda`} aria-live="polite" className="leading-relaxed text-queda">{invalido && "Escreva um valor maior que zero, como 200 ou 150,50."}</span>
      </div>
      <p role="status" className={resultado ? "text-base font-semibold leading-relaxed max-w-[42rem]" : "sr-only"}>
        {resultado && `Com ${moeda(aporte, "BRL")} a mais, ${SITUACAO[resultado.situacao]}`}
      </p>
      {resultado && (
        <>
          <ul className="border-t border-linha max-w-[42rem]">{resultado.tipos.map((x) => <Tipo key={x.tipo} {...x} />)}</ul>
          <p className="text-texto-2 leading-relaxed max-w-[75ch]">
            Como a conta é feita: o valor entra no total da carteira e é dividido entre os tipos que ficariam abaixo da meta, na proporção do que falta em cada um. A barra mostra como cada tipo ficaria, e o traço marca a sua meta.
          </p>
          <p className="text-texto-2 leading-relaxed max-w-[75ch]">
            Isto é só aritmética sobre a meta que você escolheu, não uma recomendação de investimento. A conta não inclui taxas nem impostos, e não considera que alguns ativos só são vendidos em cotas inteiras.
          </p>
        </>
      )}
    </section>
  );
}
