import { useState } from "react";
import { SECUNDARIO, TEXTO_BOTAO } from "./estilos.js";
import { corDe, moeda, pct } from "./formato.js";
import { alternarFavorito, useFavoritos } from "./favoritos.js";
import { usePreco } from "./vivo.js";

const DESENHOS = {
  busca: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M20 20l-4-4",
  lua: "M20 14.500A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.500Z",
  sol: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.400M17.6 17.6 19 19M5 19l1.4-1.400M17.6 6.4 19 5",
  fechar: "M6 6l12 12M18 6 6 18",
  estrela: "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.900L3.5 9.700l5.9-.8Z",
  link: "M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.700l-1.3 1.300M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.700l1.3-1.3",
};
export function Icone({ nome, cheio, className = "w-5 h-5" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={`flex-none ${className}`} fill={cheio ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={DESENHOS[nome]} />
    </svg>
  );
}

// Círculo = cripto, quadrado = fundo, contorno = moeda de país.
const CONHECIDOS = { "c:bitcoin": ["₿", 0], "c:ethereum": ["Ξ", 1], "c:solana": ["S", 2] };
const FUNDOS = ["#ffc05c", "#a1b5d8", "#5cece8", "#cdd7ea", "#98f7f1", "#fb9aa8", "#6ee7b7"];
export function Simbolo({ a, grande }) {
  const [letra, i] = CONHECIDOS[a.id] ?? [
    a.tipo === "moeda" ? a.cod : a.tipo === "fundo" ? a.sigla : a.cod.slice(0, a.tipo === "cripto" ? 1 : 2),
    a.tipo === "cripto" ? [...a.id].reduce((s, c) => s + c.codePointAt(0), 0) % FUNDOS.length : 3,
  ];
  const curta = [...letra].length === 1;
  const tamanho = grande ? (curta ? "text-xl" : a.tipo === "moeda" ? "text-sm" : "text-base") : curta ? "text-base" : a.tipo === "moeda" ? "text-[11px]" : "text-xs";
  return (
    <span aria-hidden="true" style={a.tipo === "moeda" ? undefined : { background: FUNDOS[i] }}
      className={`grid place-items-center flex-none font-bold ${grande ? "w-11 h-11" : "w-8 h-8"} ${tamanho} ${
        a.tipo === "moeda" ? "rounded-full border border-texto-3 text-texto" : `text-[#1a2235] ${a.tipo === "cripto" ? "rounded-full" : "rounded-md"}`}`}>
      {letra}
    </span>
  );
}

export function Variacao({ v, className = "" }) {
  return <span className={`font-numero font-medium whitespace-nowrap ${corDe(v)} ${className}`}>{pct(v)}</span>;
}

export function Estrela({ a, className = "" }) {
  const marcado = useFavoritos().includes(a.id);
  return (
    <button type="button" aria-pressed={marcado} aria-label={`Favoritar ${a.nome}`} title={marcado ? "Tirar dos favoritos" : "Favoritar"}
      onClick={(e) => { e.stopPropagation(); alternarFavorito(a.id); }}
      className={`grid place-items-center flex-none rounded-lg ${marcado ? "text-destaque" : "text-texto-3 hover:text-texto"} ${className}`}>
      <Icone nome="estrela" cheio={marcado} />
    </button>
  );
}

/** Preço e variação que se atualizam sozinhos. */
export function PrecoVivo({ a }) {
  return moeda(usePreco(a).preco, a.moeda);
}
export function DiaVivo({ a, className }) {
  return <Variacao v={usePreco(a).dia} className={className} />;
}

/** Botão para o que não dá para desfazer: só age depois de a pessoa confirmar. */
export function Confirmar({ botao, pergunta, onSim }) {
  const [confirmando, setConfirmando] = useState(false);
  if (!confirmando) return <button type="button" onClick={() => setConfirmando(true)} className={`self-start ${TEXTO_BOTAO}`}>{botao}</button>;
  return (
    <div role="group" aria-label={`Confirmar: ${botao}`} className="flex flex-wrap items-center gap-2">
      <span className="w-full">{pergunta}</span>
      <button type="button" autoFocus onClick={onSim} className={`${SECUNDARIO} text-queda`}>Sim, {botao.toLowerCase()}</button>
      <button type="button" onClick={() => setConfirmando(false)} className={SECUNDARIO}>Cancelar</button>
    </div>
  );
}

export function Marca() {
  return (
    <svg aria-hidden="true" viewBox="0 0 50 50" className="w-9 h-9 flex-none">
      <circle cx="25" cy="25" r="25" fill="rgb(var(--marca))" />
      <path fill="url(#marca)" d="M28.844 44.988C27.6493 44.988 26.2413 44.7107 24.62 44.156C22.9987 43.5587 21.3987 42.812 19.82 41.916C18.284 41.02 17.004 40.0813 15.98 39.1C14.9987 38.1187 14.508 37.2227 14.508 36.412C14.508 35.3027 14.572 33.8947 14.7 32.188C14.8707 30.4387 14.956 28.604 14.956 26.684V15.612C14.956 11.4307 15.8093 8.46533 17.516 6.716C19.2653 4.924 21.676 4.028 24.748 4.028C26.028 4.028 27.3293 4.36933 28.652 5.052C30.0173 5.73466 31.276 6.588 32.428 7.612C33.6227 8.636 34.5827 9.70266 35.308 10.812C36.0333 11.9213 36.396 12.9027 36.396 13.756C36.396 14.7373 36.332 15.8467 36.204 17.084C36.076 18.2787 35.8627 19.388 35.564 20.412L29.228 18.94C29.3987 17.916 29.548 16.828 29.676 15.676C29.8467 14.524 29.932 13.3293 29.932 12.092C29.932 10.684 29.1853 9.98 27.692 9.98C25.8147 9.98 24.3213 10.5133 23.212 11.58C22.1027 12.604 21.548 14.3747 21.548 16.892V29.244C21.548 31.3773 21.484 33.084 21.356 34.364C21.2707 35.644 21.228 36.54 21.228 37.052C21.228 38.5453 21.996 39.292 23.532 39.292C25.5373 39.292 27.18 38.8227 28.46 37.884C29.74 36.9453 30.8493 35.452 31.788 33.404H32.556L37.868 36.476C36.972 39.2067 35.7347 41.3187 34.156 42.812C32.62 44.2627 30.8493 44.988 28.844 44.988Z" />
      <defs>
        <linearGradient id="marca" x1="25.96" y1="8.02" x2="13.34" y2="13.84" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1A2235" /><stop offset="1" stopColor="#3B598E" />
        </linearGradient>
      </defs>
    </svg>
  );
}
