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
  await page.locator("tbody").getByRole("button", { name: /Maxi Renda/ }).click();
  await expect(page.getByText("O que aconteceu")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Maxi Renda FII", exact: true })).toBeVisible();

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

test("trocar de modo muda as cores e a escolha fica salva", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const fundo = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(await fundo()).toBe("rgb(248, 250, 252)");
  await page.getByRole("button", { name: "Usar modo escuro" }).click();
  expect(await fundo()).toBe("rgb(26, 34, 53)");
  await page.reload();
  await expect(page.getByRole("button", { name: "Usar modo claro" })).toBeVisible();
  expect(await fundo()).toBe("rgb(26, 34, 53)");
});

test("busca, abas e ordenação filtram a tabela", async ({ page }) => {
  await page.goto("/");
  const linhas = page.locator("tbody tr");
  await page.getByRole("button", { name: "Fundos imobiliários" }).click();
  await expect(linhas).toHaveCount(3);
  await page.getByLabel("Buscar ativo", { exact: true }).fill("logistica");
  await expect(linhas).toHaveCount(1);
  await page.getByLabel("Buscar ativo", { exact: true }).fill("xyz");
  await expect(page.getByText("Nenhum ativo encontrado")).toBeVisible();
  await page.getByRole("button", { name: "Limpar busca" }).click();
  await expect(linhas).toHaveCount(6);

  await page.getByRole("button", { name: "No dia" }).click();
  const valores = (await page.locator("tbody tr td:nth-child(3)").allInnerTexts()).map((v) => parseFloat(v.replace(",", ".")));
  expect(valores).toEqual([...valores].sort((a, b) => b - a));
});
