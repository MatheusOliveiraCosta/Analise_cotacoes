// Contas da página Planejar. Funções puras: não guardam nem enviam nada.
export const LIMITE_DE_MESES = 600; // acima de 50 anos, a data deixa de dizer algo

const n = (v) => (Number.isFinite(v) && v > 0 ? v : 0);

/** Quanto sobra no mês depois de todos os gastos e das parcelas. Pode ser negativo. */
export const sobraDoMes = (d) => n(d.renda) - n(d.essenciais) - n(d.outros) - n(d.parcela);

/**
 * Simula mês a mês, sem contar rendimento: primeiro a dívida, depois a reserva, depois o objetivo.
 * Quando a dívida acaba, a parcela que ia para ela passa a ser guardada.
 * Devolve as etapas que existem, cada uma com o mês em que termina (null se não terminar).
 */
export function simular(d) {
  const meta = n(d.essenciais) * d.mesesDeReserva;
  let divida = n(d.divida), reserva = Math.min(n(d.guardado), meta), objetivo = Math.min(n(d.guardado) - reserva, n(d.objetivo));
  const parcela = divida > 0 ? n(d.parcela) : 0;
  const porMes = n(d.aporte) + parcela;
  const etapas = [
    divida > 0 && { id: "divida", valor: divida, falta: divida },
    meta > 0 && { id: "reserva", valor: meta, falta: meta - reserva },
    n(d.objetivo) > 0 && { id: "objetivo", valor: n(d.objetivo), falta: n(d.objetivo) - objetivo },
  ].filter(Boolean).map((e) => ({ ...e, fim: e.falta > 0 ? null : 0 }));
  const terminar = (id, mes) => { const e = etapas.find((x) => x.id === id); if (e && e.fim == null) e.fim = mes; };

  let juros = 0;
  for (let mes = 1; mes <= LIMITE_DE_MESES && porMes > 0 && etapas.some((e) => e.fim == null); mes++) {
    let dinheiro = porMes;
    if (divida > 0) {
      const doMes = divida * (n(d.juros) / 100);
      if (doMes >= porMes) return { etapas, meta, porMes, juros: null, dividaCresce: true };
      juros += doMes;
      divida += doMes;
      const pago = Math.min(divida, dinheiro);
      divida -= pago;
      dinheiro -= pago;
      if (divida < 0.005) { divida = 0; terminar("divida", mes); }
    }
    const paraReserva = Math.min(meta - reserva, dinheiro);
    reserva += paraReserva;
    dinheiro -= paraReserva;
    if (!divida && meta - reserva < 0.005) terminar("reserva", mes);
    objetivo += dinheiro;
    if (n(d.objetivo) - objetivo < 0.005) terminar("objetivo", mes);
  }
  return { etapas, meta, porMes, juros, dividaCresce: false };
}

/** Último mês do plano, ou null se alguma etapa não termina. */
export function duracao({ etapas }) {
  if (etapas.some((e) => e.fim == null)) return null;
  return Math.max(0, ...etapas.map((e) => e.fim));
}

export function tempo(meses) {
  const anos = Math.floor(meses / 12), resto = meses % 12;
  const partes = [anos && `${anos} ${anos === 1 ? "ano" : "anos"}`, resto && `${resto} ${resto === 1 ? "mês" : "meses"}`].filter(Boolean);
  return partes.join(" e ") || "agora";
}

export function mesDaqui(meses, hoje = new Date()) {
  return new Date(hoje.getFullYear(), hoje.getMonth() + meses, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
}

// ---- questionário de perfil

export const PERGUNTAS = [
  { id: "prazo", texto: "Quando você pretende usar o dinheiro que vai investir?", opcoes: ["Em menos de 1 ano", "Entre 1 e 5 anos", "Depois de 5 anos"] },
  { id: "queda", texto: "Se o valor investido caísse 20% em um mês, o que você faria?", opcoes: ["Tiraria tudo para não perder mais", "Esperaria, mas preocupado", "Manteria o plano com tranquilidade"] },
  { id: "objetivo", texto: "O que importa mais para você?", opcoes: ["Não perder dinheiro", "Equilibrar segurança e ganho", "Buscar ganho maior, mesmo com perdas no caminho"] },
  { id: "experiencia", texto: "Quanto você já investiu?", opcoes: ["Nunca, ou só poupança", "Renda fixa, como CDB e Tesouro", "Também ações, fundos ou criptomoedas"] },
  { id: "renda", texto: "Como está a sua renda?", opcoes: ["Incerta, ou estou sem renda", "Varia, mas costuma cobrir os gastos", "Estável e com sobra"] },
];

/** Prazo curto ou medo de queda pesam mais que a soma: não se compensa isso com experiência. */
export function perfilDe(respostas) {
  if (PERGUNTAS.some((p) => respostas[p.id] == null)) return null;
  const pontos = PERGUNTAS.reduce((s, p) => s + respostas[p.id], 0);
  if (respostas.prazo === 0 || respostas.queda === 0 || pontos <= 3) return "conservador";
  if (pontos >= 8 && respostas.queda === 2 && respostas.prazo === 2) return "arrojado";
  return "moderado";
}
