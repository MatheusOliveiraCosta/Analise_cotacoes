import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\//, (r) => r.abort());
  await page.routeWebSocket(/binance/, () => {});
});
const campo = (page, nome) => page.getByLabel(nome);

async function preencher(page, valores) {
  for (const [nome, v] of Object.entries(valores)) await campo(page, nome).fill(v);
}

test("chega pelo menu e volta para os mercados", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Planejar" }).filter({ visible: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Planeje antes de investir");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.goBack();
  await expect(page.locator("tbody tr")).toHaveCount(14);
});

test("mostra a sobra, a data da reserva e o efeito de cortar gastos", async ({ page }) => {
  await page.goto("/#planejar");
  await preencher(page, { "Quanto você recebe": "3.000", "Gastos essenciais": "1.500", "Outros gastos": "1.000" });
  await expect(page.getByText("Seu plano termina em 1 ano e 6 meses")).toBeVisible();
  await expect(page.getByText(/^Sobram R\$\s500 por mês/)).toBeVisible();
  await expect(page.getByText(/você termina 5 meses antes/)).toBeVisible();
  await page.getByRole("button", { name: "Variável" }).click();
  await expect(page.getByText("Seu plano termina em 3 anos")).toBeVisible();
});

test("avisa quando a conta não fecha e quando a dívida só cresce", async ({ page }) => {
  await page.goto("/#planejar");
  await preencher(page, { "Quanto você recebe": "2000", "Gastos essenciais": "1800", "Outros gastos": "500" });
  await expect(page.getByRole("heading", { name: /Faltam R\$\s300 por mês/ })).toBeVisible();
  await preencher(page, { "Outros gastos": "0", "Quanto você deve hoje": "5000" });
  await preencher(page, { "Juros da dívida": "12" });
  await expect(page.getByRole("heading", { name: "A dívida cresce mais rápido do que você paga" })).toBeVisible();
});

test("o questionário mostra o perfil sem indicar investimento", async ({ page }) => {
  await page.goto("/#planejar");
  for (const o of ["Depois de 5 anos", "Manteria o plano com tranquilidade", "Equilibrar segurança e ganho", "Nunca, ou só poupança"]) await page.getByText(o).click();
  await expect(page.getByText("Falta 1 pergunta para ver o seu perfil.")).toBeVisible();
  await page.getByText("Estável e com sobra").click();
  await expect(page.getByRole("heading", { name: "Moderado" })).toBeVisible();
  await expect(page.getByText("não recomenda investimentos")).toBeVisible();
});

test("só guarda as respostas se a pessoa pedir, e apaga de verdade", async ({ page }) => {
  await page.goto("/#planejar");
  const salvo = () => page.evaluate(() => localStorage.getItem("planejar"));
  await campo(page, "Quanto você recebe").fill("3000");
  expect(await salvo()).toBeNull();
  await page.getByLabel("Lembrar minhas respostas").check();
  await page.reload();
  await expect(campo(page, "Quanto você recebe")).toHaveValue("3000");
  await page.getByRole("button", { name: "Apagar tudo" }).click();
  await expect(campo(page, "Quanto você recebe")).toHaveValue("");
  expect(await salvo()).toBeNull();
});
