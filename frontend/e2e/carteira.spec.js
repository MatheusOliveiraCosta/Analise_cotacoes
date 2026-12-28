import { expect, test } from "@playwright/test";

const FUNDOS = { dia: "2026-12-22", fundos: [["11111111000191", "Alfa Renda Fixa", "RF", 5e9, 900, 1.5, 0.05, 1.1, 13.5]] };

// Sem internet: os preços vêm de public/dados, e os fundos daqui.
test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\//, (r) => (r.request().url().endsWith("/dados/fundos.json")
    ? r.fulfill({ json: FUNDOS, headers: { "access-control-allow-origin": "*" } }) : r.abort()));
  await page.routeWebSocket(/binance/, () => {});
});
const lista = (page) => page.getByRole("region", { name: "Seus ativos" });
const itens = (page) => lista(page).getByRole("listitem");
const quantidade = (page) => page.getByLabel("Quantidade");
const guardado = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("carteira")));

async function adicionar(page, busca, nome, q) {
  await page.getByLabel("Qual ativo você tem?").fill(busca);
  await page.getByRole("list", { name: "Resultados" }).getByRole("button", { name: nome }).first().click();
  await quantidade(page).fill(q);
  await page.getByRole("button", { name: "Adicionar", exact: true }).click();
}

test("chega pelo menu, adiciona ativos e eles continuam lá ao recarregar", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Minha carteira" }).filter({ visible: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Minha carteira");
  await expect(page).toHaveTitle("Minha carteira | CoinView");
  await expect(page.getByText("Sua carteira está vazia.")).toBeVisible();
  await adicionar(page, "mxrf11", /Maxi Renda/, "1.500");
  await adicionar(page, "bitcoin", /^Bitcoin BTC/, "0,015");
  await adicionar(page, "alfa renda", /Alfa Renda Fixa/, "2");
  await page.reload();
  await expect(itens(page)).toHaveCount(3);
  await expect(itens(page).nth(0)).toContainText("1.500 cotas");
  await expect(itens(page).nth(1)).toContainText("0,015 BTC");
  await expect(itens(page).nth(1)).toContainText("US$");
  await expect(itens(page).nth(2)).toContainText(/Alfa Renda Fixa.*R\$\s3,00/);
  await expect(page.getByText(/\bNaN\b|undefined|Infinity/)).toHaveCount(0);
});

test("mostra como entendeu a quantidade e recusa o que não é número", async ({ page }) => {
  await page.goto("/#carteira");
  await page.getByLabel("Qual ativo você tem?").fill("alfa renda");
  await page.getByRole("button", { name: /Alfa Renda Fixa/ }).click();
  await quantidade(page).fill("1.500");
  await expect(page.getByText(/1\.500 cotas: R\$\s2\.250,00 pelo preço de agora/)).toBeVisible();
  for (const ruim of ["abc", "0", "-3", ""]) {
    await quantidade(page).fill(ruim);
    await page.getByRole("button", { name: "Adicionar", exact: true }).click();
    await expect(page.getByText("Escreva um número maior que zero")).toBeVisible();
  }
  expect(await guardado(page)).toBeNull();
});

test("edita a quantidade, e cancelar não muda nada", async ({ page }) => {
  await page.goto("/#carteira");
  await adicionar(page, "mxrf11", /Maxi Renda/, "10");
  await page.getByRole("button", { name: "Editar Maxi Renda FII" }).click();
  await expect(quantidade(page)).toHaveValue("10");
  await quantidade(page).fill("99");
  await page.getByRole("button", { name: "Cancelar" }).click();
  expect(await guardado(page)).toEqual([{ id: "b:MXRF11", quantidade: 10 }]);
  await page.getByRole("button", { name: "Editar Maxi Renda FII" }).click();
  await quantidade(page).fill("12");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(itens(page)).toContainText("12 cotas");
  expect(await guardado(page)).toEqual([{ id: "b:MXRF11", quantidade: 12 }]);
});

test("escolher de novo um ativo que já está na carteira avisa que a quantidade será trocada", async ({ page }) => {
  await page.goto("/#carteira");
  await adicionar(page, "mxrf11", /Maxi Renda/, "10");
  await page.getByLabel("Qual ativo você tem?").fill("mxrf11");
  await page.getByRole("button", { name: /Maxi Renda FII MXRF11/ }).click();
  await expect(page.getByText("Você já tem 10 cotas.")).toBeVisible();
  await quantidade(page).fill("15");
  await page.getByRole("button", { name: "Trocar quantidade" }).click();
  await expect(itens(page)).toHaveCount(1);
  await expect(itens(page)).toContainText("15 cotas");
});

test("remove com opção de desfazer, e apagar tudo pede confirmação", async ({ page }) => {
  await page.goto("/#carteira");
  await adicionar(page, "mxrf11", /Maxi Renda/, "10");
  await page.getByRole("button", { name: "Remover Maxi Renda FII" }).click();
  await expect(itens(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(itens(page)).toContainText("10 cotas");
  await page.getByRole("button", { name: "Apagar tudo" }).click();
  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(itens(page)).toHaveCount(1);
  await page.getByRole("button", { name: "Apagar tudo" }).click();
  await page.getByRole("button", { name: "Sim, apagar tudo" }).click();
  await expect(page.getByText("Sua carteira está vazia.")).toBeVisible();
  expect(await guardado(page)).toBeNull();
});

test("sem preço, avisa e mantém o ativo na carteira", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("carteira", '[{"id":"b:SUMIU11","quantidade":3}]'));
  await page.goto("/#carteira");
  await expect(itens(page)).toContainText("SUMIU11");
  await expect(itens(page)).toContainText("Sem preço agora");
  await expect(itens(page)).toContainText("3 cotas");
});

test("se o navegador não deixa guardar, avisa", async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error("bloqueado"); }; });
  await page.goto("/#carteira");
  await adicionar(page, "mxrf11", /Maxi Renda/, "10");
  await expect(page.getByRole("alert")).toContainText("Ela vale só até você fechar a página");
  await expect(itens(page)).toHaveCount(1);
});
