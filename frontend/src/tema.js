import { useEffect, useState } from "react";

const CORES_DA_BARRA = { claro: "#f8fafc", escuro: "#1a2235" };

// O index.html já marcou o tema antes da primeira pintura, para a tela não piscar.
export function useTema() {
  const [tema, setTema] = useState(() => document.documentElement.dataset.tema ?? "claro");
  useEffect(() => {
    document.documentElement.dataset.tema = tema;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", CORES_DA_BARRA[tema]);
  }, [tema]);

  function alternar() {
    const novo = tema === "escuro" ? "claro" : "escuro";
    setTema(novo);
    try { localStorage.setItem("tema", novo); } catch { /* navegação privada: só não lembra */ }
  }
  return [tema, alternar];
}
