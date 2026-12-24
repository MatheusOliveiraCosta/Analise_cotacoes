import { expect, test } from "@playwright/test";

test("abre com os seis ativos, sem erro e sem cortar a tela", async ({ page }) => {
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  await page.goto("/");
  await expect(page).toHaveTitle("Painel de Mercado");
  await expect(page.locator("tbody tr")).toHaveCount(6);
  await expect(page.getByText(/^Fechamento de \d{2}\/\d{2}\/\d{4}$/)).toBeVisible();
  await expect(page.getByRole("img", { name: "Gráfico do preço" })).toBeVisible();
  await expect(page.getByText(/\bNaN\b/)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(erros).toEqual([]);
});

test("escolher um ativo e um período muda o detalhe", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Maxi Renda/ }).click();
  await expect(page.getByText("O que aconteceu")).toBeVisible();
  await expect(page.locator(".font-headline-lg", { hasText: "Maxi Renda FII" })).toBeVisible();

  const frase = page.getByText(/^Nos últimos/);
  await expect(frase).toContainText("30 dias");
  await page.getByRole("button", { name: "6 meses" }).click();
  await expect(frase).toContainText("6 meses");
});

test("se os dados não carregarem, avisa em vez de ficar em branco", async ({ page }) => {
  await page.route("**/dados/**", (r) => r.fulfill({ status: 500 }));
  await page.goto("/");
  await expect(page.getByText("Não foi possível carregar os dados")).toBeVisible();
});
