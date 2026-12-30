import { expect, test } from "@playwright/test";

// Sem internet: os preços vêm de public/dados.
test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\//, (r) => r.abort());
  await page.routeWebSocket(/binance/, () => {});
});
const secao = (page) => page.getByRole("region", { name: "Suas metas" });
const campo = (page, nome) => secao(page).getByLabel(nome, { exact: true });
const guardar = (page) => secao(page).getByRole("button", { name: "Guardar metas" }).click();
const guardado = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("metas")));
const comMetas = (page, metas) => page.addInitScript((m) => localStorage.setItem("metas", JSON.stringify(m)), metas);

test("define as metas a partir de campos vazios, e elas continuam lá ao recarregar", async ({ page }) => {
  await page.goto("/#carteira");
  await expect(secao(page)).toContainText("Você ainda não definiu metas.");
  await secao(page).getByRole("button", { name: "Definir metas" }).click();
  for (const c of await secao(page).getByRole("textbox").all()) await expect(c).toHaveValue(""); // nada sugerido
  await campo(page, "Criptomoedas").fill("33,3");
  await expect(secao(page)).toContainText("Soma: 33,3%. Faltam 66,7% para 100%.");
  await campo(page, "Fundos imobiliários").fill("66,7");
  await expect(secao(page)).toContainText("Soma: 100%. Tudo certo.");
  await guardar(page);
  await page.reload();
  await expect(secao(page).getByRole("listitem")).toHaveCount(2);
  await expect(secao(page).getByRole("listitem").nth(0)).toContainText(/Criptomoedas\s*33,3%/);
  await expect(secao(page).getByRole("listitem").nth(1)).toContainText(/Fundos imobiliários\s*66,7%/);
});

test("não guarda se a soma não é 100% ou se um campo não é uma porcentagem", async ({ page }) => {
  await page.goto("/#carteira");
  await secao(page).getByRole("button", { name: "Definir metas" }).click();
  await campo(page, "ETFs").fill("80");
  await guardar(page);
  await expect(secao(page).getByRole("alert")).toContainText("As metas não foram guardadas");
  await campo(page, "Moedas").fill("30");
  await expect(secao(page)).toContainText("Soma: 110%. Passou 10% de 100%.");
  await guardar(page);
  await campo(page, "Moedas").fill("vinte");
  await expect(secao(page)).toContainText("Escreva um número de 0 a 100, como 25 ou 12,5.");
  await expect(secao(page)).not.toContainText("Soma: 80%");
  await guardar(page);
  await expect(campo(page, "Moedas")).toBeFocused();
  expect(await guardado(page)).toBeNull();
  await campo(page, "Moedas").fill("20");
  await expect(secao(page).getByRole("alert")).toHaveCount(0);
  await guardar(page);
  expect(await guardado(page)).toEqual({ MOEDA: 20, ETF: 80 });
});

test("edita as metas, e cancelar não muda nada", async ({ page }) => {
  await comMetas(page, { CRIPTO: 40, FII: 60 });
  await page.goto("/#carteira");
  await secao(page).getByRole("button", { name: "Editar metas" }).click();
  await expect(campo(page, "Criptomoedas")).toHaveValue("40");
  await campo(page, "Criptomoedas").fill("10");
  await secao(page).getByRole("button", { name: "Cancelar" }).click();
  expect(await guardado(page)).toEqual({ CRIPTO: 40, FII: 60 });
  await secao(page).getByRole("button", { name: "Editar metas" }).click();
  await campo(page, "Criptomoedas").fill("");
  await campo(page, "Fundos imobiliários").fill("100");
  await guardar(page);
  expect(await guardado(page)).toEqual({ FII: 100 });
});

test("apagar as metas pede confirmação e mantém os ativos", async ({ page }) => {
  await page.goto("/#carteira");
  await page.evaluate(() => { localStorage.setItem("metas", '{"FII":100}'); localStorage.setItem("carteira", '[{"id":"b:MXRF11","quantidade":10}]'); });
  await page.reload();
  await secao(page).getByRole("button", { name: "Apagar metas" }).click();
  await secao(page).getByRole("button", { name: "Cancelar" }).click();
  expect(await guardado(page)).toEqual({ FII: 100 });
  await secao(page).getByRole("button", { name: "Apagar metas" }).click();
  await secao(page).getByRole("button", { name: "Sim, apagar metas" }).click();
  await expect(secao(page)).toContainText("Você ainda não definiu metas.");
  expect(await guardado(page)).toBeNull();
  await expect(page.getByRole("region", { name: "Seus ativos" }).getByRole("listitem")).toHaveCount(1);
});

test("apagar tudo leva os ativos e as metas", async ({ page }) => {
  await page.goto("/#carteira");
  await page.evaluate(() => { localStorage.setItem("metas", '{"FII":100}'); localStorage.setItem("carteira", '[{"id":"b:MXRF11","quantidade":10}]'); });
  await page.reload();
  await page.getByRole("button", { name: "Apagar tudo" }).click();
  await expect(page.getByText("Apagar todos os ativos e as metas?")).toBeVisible();
  await page.getByRole("button", { name: "Sim, apagar tudo" }).click();
  await expect(secao(page)).toContainText("Você ainda não definiu metas.");
  expect(await page.evaluate(() => [localStorage.getItem("metas"), localStorage.getItem("carteira")])).toEqual([null, null]);
});

test("se o navegador não deixa guardar as metas, avisa", async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error("bloqueado"); }; });
  await page.goto("/#carteira");
  await secao(page).getByRole("button", { name: "Definir metas" }).click();
  await campo(page, "ETFs").fill("100");
  await guardar(page);
  await expect(page.getByRole("alert")).toContainText("Ela vale só até você fechar a página");
  await expect(secao(page).getByRole("listitem")).toHaveCount(1);
});
