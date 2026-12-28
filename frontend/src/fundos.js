import { useEffect, useState } from "react";
import { lerFundos } from "./dados.js";

/** Os fundos da CVM, { dia, fundos }, lidos só quando alguém precisa deles: o arquivo é grande. */
export function useFundos(precisa) {
  const [fundos, setFundos] = useState(null);
  const [erro, setErro] = useState(false);
  useEffect(() => {
    if (!precisa || fundos) return;
    let vivo = true;
    lerFundos().then((d) => { if (vivo) { setFundos(d); setErro(false); } }).catch(() => vivo && setErro(true));
    return () => { vivo = false; };
  }, [precisa, fundos]);
  return [fundos, erro];
}
