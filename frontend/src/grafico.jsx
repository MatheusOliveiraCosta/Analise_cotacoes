import { useState } from "react";
import { corDe, quando, variacao } from "./formato.js";

function escala(serie) {
  const closes = serie.map((p) => p.close);
  const min = Math.min(...closes), max = Math.max(...closes);
  return { min, max, vao: max - min || 1 };
}
const caminho = (serie, x, y) => serie.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.close).toFixed(1)}`).join(" ");

export function MiniGrafico({ valores }) {
  if (!(valores?.length > 1)) return <span className="block w-24 h-8" />;
  const serie = valores.map((close) => ({ close }));
  const { min, vao } = escala(serie);
  const d = caminho(serie, (i) => (i / (serie.length - 1)) * 96, (c) => 3 + (1 - (c - min) / vao) * 26);
  return (
    <svg aria-hidden="true" viewBox="0 0 96 32" className={`w-24 h-8 ${corDe(variacao(serie))}`} fill="none">
      <path d={d} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

const W = 600, H = 240, VOL = 36, TOPO = 12;

export function Grafico({ serie, m }) {
  const [i, setI] = useState(null);
  if (!serie?.length) return <div className="h-full grid place-items-center text-texto-3">Sem dados para este período</div>;

  const { min, max, vao } = escala(serie);
  const maxVol = Math.max(...serie.map((p) => p.volume));
  const base = maxVol ? H - VOL - 14 : H - 12; // sem volume, o preço usa a altura toda
  const x = (k) => (k / (serie.length - 1 || 1)) * W;
  const y = (c) => TOPO + (1 - (c - min) / vao) * (base - TOPO);
  const linha = caminho(serie, x, y);
  const barra = Math.max(1, (W / serie.length) * 0.55);
  const ponto = i == null ? null : serie[Math.min(i, serie.length - 1)];
  const guias = [max, (max + min) / 2, min];

  function mover(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    setI(Math.round(f * (serie.length - 1)));
  }

  return (
    <div className="flex h-full gap-3">
      <div className="relative flex-1 min-w-0 touch-pan-y" onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setI(null)}>
        <svg role="img" aria-label="Gráfico do preço no período" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none"
          className={`w-full h-full ${corDe(variacao(serie))}`} fill="none">
          {guias.map((g, k) => <line key={k} x1="0" x2={W} y1={y(g)} y2={y(g)} className="stroke-linha" vectorEffect="non-scaling-stroke" />)}
          {maxVol > 0 && serie.map((p, k) => {
            const h = (p.volume / maxVol) * VOL;
            return <rect key={k} x={x(k) - barra / 2} y={H - h} width={barra} height={h} className="fill-texto-3" opacity="0.35" />;
          })}
          <path d={`${linha} L${W} ${base} L0 ${base} Z`} fill="currentColor" opacity="0.08" />
          <path d={linha} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          {ponto && <line x1={x(i)} x2={x(i)} y1="0" y2={H} className="stroke-texto-3" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />}
        </svg>
        {ponto && (
          <div className="absolute top-0 px-2.5 py-1.5 rounded-md bg-texto text-fundo text-xs whitespace-nowrap pointer-events-none"
            style={x(i) > W / 2 ? { right: `${100 - (x(i) / W) * 100 + 2}%` } : { left: `${(x(i) / W) * 100 + 2}%` }}>
            <strong>{m(ponto.close)}</strong> em {quando(ponto.t)}
          </div>
        )}
      </div>
      <div aria-hidden="true" className="relative w-[5.75rem] flex-none text-[11px] text-texto-3 tabular-nums">
        {guias.map((g, k) => <span key={k} className="absolute left-0 -translate-y-1/2 whitespace-nowrap" style={{ top: `${(y(g) / H) * 100}%` }}>{m(g)}</span>)}
      </div>
    </div>
  );
}
