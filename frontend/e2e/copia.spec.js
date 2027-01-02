import { Buffer } from "node:buffer";
import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

// Sem internet: os preços vêm de public/dados.
test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\//, (r) => r.abort());
  await page.routeWebSocket(/binance/, () => {});
});
const secao = (page) => page.getByRole("region", { name: "Cópia da carteira" });
const botao = (page, nome) => secao(page).getByRole("button", { name: nome, exact: true });
const guardado = (page) => page.evaluate(() => ["carteira", "metas"].map((k) => JSON.parse(localStorage.getItem(k))));
const ITENS = [{ id: "b:MXRF11", quantidade: 10 }, { id: "c:bitcoin", quantidade: 0.015 }];
const METAS = { CRIPTO: 40, FII: 60 };

async function abrirCom(page, itens, metas) {
  await page.goto("/#carteira");
  await page.evaluate(([c, m]) => {
    if (c) localStorage.setItem("carteira", JSON.stringify(c));
    if (m) localStorage.setItem("metas", JSON.stringify(m));
  }, [itens, metas]);
  await page.reload();
}
/** Escolhe o arquivo pelo botão, como a pessoa faz. */
async function escolher(page, conteudo) {
  const janela = page.waitForEvent("filechooser");
  await botao(page, "Importar arquivo").click();
  await (await janela).setFiles({ name: "carteira.json", mimeType: "application/json", buffer: Buffer.from(typeof conteudo === "string" ? conteudo : JSON.stringify(conteudo)) });
}
const arquivo = (trocas) => ({ site: "CoinView", versao: 1, carteira: ITENS, metas: METAS, ...trocas });

test("exporta, apaga tudo e traz de volta pelo arquivo", async ({ page }) => {
  await abrirCom(page, ITENS, METAS);
  const baixando = page.waitForEvent("download");
  await botao(page, "Exportar arquivo").click();
  const baixado = await baixando;
  expect(baixado.suggestedFilename()).toMatch(/^carteira-coinview-\d{4}-\d{2}-\d{2}\.json$/);
  const texto = await readFile(await baixado.path(), "utf8");
  await page.getByRole("button", { name: "Apagar tudo" }).click();
  await page.getByRole("button", { name: "Sim, apagar tudo" }).click();
  expect(await guardado(page)).toEqual([null, null]);

  await escolher(page, texto);
  await expect(secao(page)).toContainText("O arquivo tem 2 ativos e as suas metas.");
  await botao(page, "Importar").click();
  await expect(secao(page).getByRole("status")).toContainText("Carteira importada");
  await expect(botao(page, "Importar arquivo")).toBeFocused();
  expect(await guardado(page)).toEqual([ITENS, METAS]);
  await expect(page.getByRole("region", { name: "Seus ativos" }).getByRole("listitem")).toHaveCount(2);
});

test("sem nada na carteira, só oferece importar", async ({ page }) => {
  await page.goto("/#carteira");
  await expect(botao(page, "Importar arquivo")).toBeVisible();
  await expect(botao(page, "Exportar arquivo")).toHaveCount(0);
});

test("avisa o que vai ser trocado, e cancelar não muda nada", async ({ page }) => {
  await abrirCom(page, [{ id: "m:USD", quantidade: 5 }], { MOEDA: 100 });
  await escolher(page, arquivo({ carteira: [ITENS[0]], metas: null }));
  await expect(secao(page)).toContainText("O arquivo tem 1 ativo e nenhuma meta.");
  await expect(secao(page)).toContainText("no lugar de tudo o que está aqui, inclusive as metas");
  await botao(page, "Cancelar").click();
  expect(await guardado(page)).toEqual([[{ id: "m:USD", quantidade: 5 }], { MOEDA: 100 }]);
  await escolher(page, arquivo({ carteira: [ITENS[0]], metas: null })); // o mesmo arquivo pode ser escolhido de novo
  await botao(page, "Importar").click();
  expect(await guardado(page)).toEqual([[ITENS[0]], null]);
});

test("arquivo com problema mostra o motivo e não mexe na carteira", async ({ page }) => {
  await abrirCom(page, ITENS, METAS);
  const casos = [["isto não é json", "não é uma carteira exportada do CoinView"], [arquivo({ versao: 2 }), "outra versão"],
    [arquivo({ carteira: [{ id: "m:USD", quantidade: -1 }] }), "quantidade errada"], [arquivo({ metas: { FII: 90 } }), "não somam 100%"],
    [" ".repeat(1_000_001), "grande demais"]];
  for (const [conteudo, motivo] of casos) {
    await escolher(page, conteudo);
    await expect(secao(page).getByRole("alert")).toContainText(motivo);
    await expect(secao(page).getByRole("alert")).toContainText("Nada foi mudado");
    await expect(botao(page, "Importar")).toHaveCount(0);
  }
  expect(await guardado(page)).toEqual([ITENS, METAS]);
  await escolher(page, arquivo());
  await expect(secao(page).getByRole("alert")).toHaveCount(0);
});

test("se o navegador não deixa guardar o que foi importado, avisa", async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error("bloqueado"); }; });
  await page.goto("/#carteira");
  await escolher(page, arquivo());
  await botao(page, "Importar").click();
  await expect(page.getByRole("alert")).toContainText("Ela vale só até você fechar a página");
  await expect(page.getByRole("region", { name: "Seus ativos" }).getByRole("listitem")).toHaveCount(2);
});
