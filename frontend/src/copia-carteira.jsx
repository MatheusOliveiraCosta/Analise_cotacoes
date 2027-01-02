import { useRef, useState } from "react";
import { lerArquivo, montarArquivo, nomeDoArquivo } from "./arquivo.js";
import { PRINCIPAL, SECUNDARIO } from "./estilos.js";

const TAMANHO_MAXIMO = 1_000_000; // em bytes. Uma carteira tem poucos milhares: acima disso é o arquivo errado

/** Entrega o texto como um download. O arquivo é criado aqui mesmo, no navegador. */
function baixar(texto, nome) {
  const url = URL.createObjectURL(new Blob([texto], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000); // alguns navegadores ainda estão lendo logo depois do clique
}

async function abrir(arquivo) {
  if (arquivo.size > TAMANHO_MAXIMO) return { erro: "Este arquivo é grande demais para ser uma carteira do CoinView." };
  try { return lerArquivo(await arquivo.text()); } catch { return { erro: "Não foi possível abrir o arquivo." }; }
}

function resumo({ itens, metas }) {
  const ativos = itens.length === 0 ? "nenhum ativo" : itens.length === 1 ? "1 ativo" : `${itens.length.toLocaleString("pt-BR")} ativos`;
  return `O arquivo tem ${ativos} e ${metas ? "as suas metas" : "nenhuma meta"}.`;
}

/** Exportar e importar a carteira. Nada muda antes de a pessoa ver o que tem no arquivo e confirmar. */
export function Copia({ itens, metas, onImportar }) {
  const [lido, setLido] = useState(null); // { itens, metas } esperando a confirmação, ou { erro }
  const [aviso, setAviso] = useState("");
  const campo = useRef(null), botao = useRef(null);
  const temAlgo = itens.length > 0 || metas != null;

  function exportar() {
    baixar(montarArquivo(itens, metas), nomeDoArquivo(new Date()));
    setLido(null);
    setAviso("Arquivo criado. Procure nos downloads do seu aparelho.");
  }
  async function escolher(e) {
    const [arquivo] = e.target.files;
    if (!arquivo) return;
    setAviso("");
    setLido(await abrir(arquivo));
    campo.current.value = ""; // sem isto, escolher o mesmo arquivo de novo não faria nada
  }
  function fechar(texto) {
    setLido(null);
    setAviso(texto);
    botao.current.focus();
  }
  function importar() {
    const guardou = onImportar(lido);
    fechar(guardou ? "Carteira importada." : "Carteira importada, mas o navegador não deixou guardar: ela vale só até você fechar a página.");
  }
  return (
    <section aria-label="Cópia da carteira" className="border-t border-linha pt-8 min-w-0 flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Cópia da carteira</h2>
        <p className="mt-2 text-texto-2 leading-relaxed max-w-[75ch]">
          Como a carteira fica só neste navegador, ela some se você limpar os dados dele. Exporte um arquivo para ter uma cópia ou para levar a carteira a outro aparelho. Ele mostra o que você tem, então guarde em um lugar seguro.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {temAlgo && <button type="button" onClick={exportar} className={SECUNDARIO}>Exportar arquivo</button>}
        <button ref={botao} type="button" onClick={() => campo.current.click()} className={SECUNDARIO}>Importar arquivo</button>
        <input ref={campo} type="file" accept=".json,application/json" onChange={escolher} hidden />
      </div>
      <p role="status" className={aviso ? "self-start rounded-lg bg-campo px-4 py-3" : "sr-only"}>{aviso}</p>
      {lido?.erro && <p role="alert" className="text-queda leading-relaxed">{lido.erro} Nada foi mudado na sua carteira.</p>}
      {lido && !lido.erro && (
        <div role="group" aria-label="Confirmar a importação" className="flex flex-col gap-4 leading-relaxed">
          <p className="max-w-[75ch]">
            <span className="font-semibold">{resumo(lido)}</span>
            {temAlgo && " Ele entra no lugar de tudo o que está aqui, inclusive as metas. Não dá para desfazer."}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" autoFocus onClick={importar} className={PRINCIPAL}>Importar</button>
            <button type="button" onClick={() => fechar("")} className={SECUNDARIO}>Cancelar</button>
          </div>
        </div>
      )}
    </section>
  );
}
