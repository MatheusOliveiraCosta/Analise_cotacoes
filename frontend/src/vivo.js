// Preços que mudam com a página aberta. Cada linha da tela escuta só o próprio ativo.
import { useSyncExternalStore } from "react";
import { lerExterno } from "./dados.js";

const vivos = new Map(); // id -> { preco, dia }
const ouvintes = new Map();
let estado = "conectando"; // conectando | aovivo | parado
const ouvintesDoEstado = new Set();

function publicar(id, preco, dia) {
  if (!(preco > 0) || !Number.isFinite(dia)) return;
  const antes = vivos.get(id);
  if (antes?.preco === preco && antes.dia === dia) return;
  vivos.set(id, { preco, dia });
  ouvintes.get(id)?.forEach((f) => f());
}
function mudarEstado(novo) {
  if (novo === estado) return;
  estado = novo;
  ouvintesDoEstado.forEach((f) => f());
}

/** Último preço conhecido: o ao vivo ou, sem ele, o da lista. */
export const agora = (a) => vivos.get(a.id) ?? a;

export function usePreco(a) {
  return useSyncExternalStore(
    (f) => {
      if (!ouvintes.has(a.id)) ouvintes.set(a.id, new Set());
      ouvintes.get(a.id).add(f);
      return () => ouvintes.get(a.id).delete(f);
    },
    () => vivos.get(a.id),
  ) ?? a;
}
export const useEstado = () =>
  useSyncExternalStore((f) => { ouvintesDoEstado.add(f); return () => ouvintesDoEstado.delete(f); }, () => estado);

function acompanharCripto(ativos) {
  const porPar = new Map(ativos.filter((a) => a.par).map((a) => [a.par, a.id]));
  let ws, espera, falhas = 0, vivo = true;
  function conectar() {
    ws = new WebSocket("wss://data-stream.binance.vision/ws/!miniTicker@arr");
    ws.onmessage = (e) => {
      falhas = 0;
      mudarEstado("aovivo");
      for (const x of JSON.parse(e.data)) {
        const id = porPar.get(x.s);
        if (id) publicar(id, +x.c, (x.c / x.o - 1) * 100);
      }
    };
    // A corretora derruba conexões com 24 horas; quedas de internet também passam por aqui.
    ws.onclose = () => {
      if (!vivo) return;
      mudarEstado(falhas > 1 ? "parado" : "conectando");
      espera = setTimeout(conectar, Math.min(60_000, 1000 * 2 ** falhas++));
    };
  }
  conectar();
  return () => { vivo = false; clearTimeout(espera); ws.close(); };
}

function repetir(tarefa, ms) {
  const rodar = () => tarefa().catch(() => {}); // sem resposta, segue o último valor
  rodar();
  const t = setInterval(rodar, ms);
  return () => clearInterval(t);
}

function acompanharMoedas(ativos) {
  const pares = ativos.filter((a) => a.aoVivo).map((a) => `${a.cod}-BRL`).join();
  if (!pares) return () => {};
  return repetir(async () => {
    const d = await lerExterno(`https://economia.awesomeapi.com.br/json/last/${pares}`);
    for (const x of Object.values(d)) publicar(`m:${x.code}`, +x.bid, +x.pctChange);
  }, 60_000);
}

function acompanharBolsa() {
  return repetir(async () => {
    const d = await lerExterno("https://brapi.dev/api/quote/list?type=fund&limit=2000");
    for (const x of d.stocks) publicar(`b:${x.stock}`, x.close, x.change);
  }, 5 * 60_000);
}

/** Liga tudo e pausa quando a aba fica escondida, para não gastar internet à toa. */
export function acompanhar(ativos) {
  let parar = [];
  const ligar = () => { parar = [acompanharCripto(ativos), acompanharMoedas(ativos), acompanharBolsa()]; };
  const desligar = () => { parar.forEach((f) => f()); parar = []; };
  const aoMudar = () => { desligar(); if (!document.hidden) ligar(); };
  aoMudar();
  document.addEventListener("visibilitychange", aoMudar);
  return () => { document.removeEventListener("visibilitychange", aoMudar); desligar(); };
}
