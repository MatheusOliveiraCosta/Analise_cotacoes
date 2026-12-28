import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// Os testes não usam a internet: as listas vêm de public/dados e o resto é respondido aqui.
const COTAS = Array.from({ length: 53 }, (_, i) => 1 + i / 100);
const FUNDOS = {
  dia: "2026-12-22",
  fundos: [
    ["11111111000191", "Alfa Renda Fixa", "RF", 5e9, 900, 1.52, 0.05, 1.1, 13.5],
    ["22222222000191", "Beta Ações", "AC", 2e8, 300, 3.1, -0.8, -2, null],
  ],
};
const dia = (n) => Date.UTC(2026, 11, 24) - n * 864e5;
const VELAS = Array.from({ length: 200 }, (_, i) => [dia(199 - i), "1", "1", "1", String(100 + (i % 9)), "5", dia(199 - i), "500"]);

async function preparar(page, { listas = 200, caminho = "/" } = {}) {
  await page.route(/^https:\/\//, (r) => {
    const url = r.request().url();
    const json = (dados) => r.fulfill({ json: dados, headers: { "access-control-allow-origin": "*" } });
    if (url.endsWith("/dados/fundos.json")) return json(FUNDOS);
    if (url.endsWith("/dados/fundos/11.json")) return json({ 11111111000191: COTAS });
    if (url.includes("/klines")) return json(VELAS);
    return r.abort(); // o site tem que se virar com a cópia local
  });
  if (listas !== 200) await page.route("**/dados/{cripto,moedas,b3}.json", (r) => r.fulfill({ status: listas }));
  let enviar;
  await page.routeWebSocket(/binance/, (ws) => { enviar = (x) => ws.send(JSON.stringify([x])); });
  await page.goto(caminho);
  return { preco: (x) => enviar(x) };
}
const linhas = (page) => page.locator("tbody tr");

test("abre com os destaques, sem erro e sem cortar a tela", async ({ page }) => {
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  await preparar(page);
  await expect(page).toHaveTitle("CoinView");
  await expect(linhas(page)).toHaveCount(14);
  await expect(page.getByRole("heading", { level: 2, name: "Bitcoin", exact: true })).toBeVisible();
  await expect(page.getByRole("img", { name: "Gráfico do preço" })).toBeVisible();
  await expect(page.getByText(/\bNaN\b|undefined|Infinity/)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(erros).toEqual([]);
});

test("o preço muda sozinho quando a corretora avisa", async ({ page }) => {
  const { preco } = await preparar(page);
  const bitcoin = linhas(page).filter({ hasText: "Bitcoin" });
  await expect(bitcoin).toBeVisible();
  preco({ s: "BTCUSDT", c: "50000.00", o: "40000.00" });
  await expect(bitcoin).toContainText("50.000,00");
  await expect(bitcoin).toContainText("+25,00%");
  preco({ s: "BTCUSDT", c: "30000.00", o: "40000.00" });
  await expect(bitcoin).toContainText("-25,00%");
  await expect(page.getByText("Preço ao vivo")).toBeVisible();
});

test("cada aba mostra o seu tipo de ativo", async ({ page }) => {
  await preparar(page);
  const abas = page.getByRole("group", { name: "Tipo de ativo" });
  for (const [aba, ativo] of [["Memecoins", "Dogecoin"], ["Moedas", "Dólar americano"], ["ETFs", "BOVA11"], ["Fundos imobiliários", "MXRF11"]]) {
    await abas.getByRole("button", { name: aba, exact: true }).click();
    await expect(linhas(page).filter({ hasText: ativo }).first()).toBeVisible();
  }
  await abas.getByRole("button", { name: "Criptomoedas" }).click();
  await expect(linhas(page)).toHaveCount(50);
  await page.getByRole("button", { name: "Mostrar mais" }).click();
  await expect(linhas(page)).toHaveCount(100);
});

test("fundos de investimento: lista, classe e histórico", async ({ page }) => {
  await preparar(page);
  await page.getByRole("button", { name: "Fundos de investimento" }).click();
  await expect(linhas(page)).toHaveCount(2);
  await page.getByRole("button", { name: "Renda fixa", exact: true }).click();
  await expect(linhas(page)).toHaveCount(1);
  await linhas(page).getByRole("button", { name: /Alfa/ }).last().click();
  await expect(page.getByText(/^Nos últimos 12 meses, a cota/)).toContainText("subiu 52,00%");
  await expect(page.getByText("Cota de 22/12/2026, publicada pela CVM")).toBeVisible();
});

test("a busca acha qualquer ativo, com ou sem acento, e fundos pelo CNPJ", async ({ page }) => {
  await preparar(page);
  await expect(linhas(page)).toHaveCount(14);
  const campo = page.getByLabel("Buscar ativo", { exact: true });
  await campo.fill("dolar americano");
  await expect(linhas(page).first()).toContainText("USD");
  await campo.fill("beta acoes");
  await expect(linhas(page).first()).toContainText("Beta Ações");
  await campo.fill("11.111.111/0001-91");
  await expect(linhas(page)).toHaveCount(1);
  await campo.fill("zzzzqqq");
  await expect(page.getByText("0 resultados")).toBeVisible();
  await page.getByRole("button", { name: "Limpar busca" }).click();
  await expect(linhas(page)).toHaveCount(14);
});

test("ordena do maior para o menor", async ({ page }) => {
  await preparar(page);
  await page.getByRole("columnheader", { name: "No dia" }).getByRole("button").click();
  const v = (await page.locator("tbody tr td:nth-child(4)").allInnerTexts()).map((x) => parseFloat(x.replace(",", ".")));
  expect(v).toEqual([...v].sort((a, b) => b - a));
});

test("trocar de modo muda as cores e a escolha fica salva", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await preparar(page);
  const fundo = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(await fundo()).toBe("rgb(248, 250, 252)");
  await page.getByRole("button", { name: "Usar modo escuro" }).click();
  expect(await fundo()).toBe("rgb(26, 34, 53)");
  await page.reload();
  await expect(page.getByRole("button", { name: "Usar modo claro" })).toBeVisible();
});

test("se os dados não carregarem, avisa em vez de ficar em branco", async ({ page }) => {
  await preparar(page, { listas: 500 });
  await expect(page.getByText("Não foi possível carregar os dados")).toBeVisible();
});

test("favoritos ficam salvos e viram a primeira tela de quem volta", async ({ page }) => {
  await preparar(page);
  await linhas(page).filter({ hasText: "Maxi Renda" }).getByRole("button", { name: "Maxi Renda FII MXRF11" }).click();
  const estrela = page.getByRole("article").getByRole("button", { name: "Favoritar Maxi Renda FII" });
  await estrela.click();
  await expect(estrela).toHaveAttribute("aria-pressed", "true");
  await page.goto("/");
  await expect(linhas(page)).toHaveCount(1);
  await expect(linhas(page)).toContainText("MXRF11");
  await linhas(page).getByRole("button", { name: /MXRF11/ }).click();
  await page.getByRole("article").getByRole("button", { name: "Favoritar Maxi Renda FII" }).click();
  await expect(page.getByText("Você ainda não tem favoritos.")).toBeVisible();
});

test("cada ativo abre pelo próprio link, inclusive fundos", async ({ page }) => {
  await preparar(page, { caminho: "/#/bolsa/mxrf11" });
  await expect(page.getByRole("article").getByRole("heading", { level: 2 })).toHaveText("Maxi Renda FII");
  await expect(page.getByRole("article").getByRole("heading", { level: 2 })).toBeInViewport();
  await expect(page).toHaveTitle("Maxi Renda FII | CoinView");
  await page.goto("/#/fundo/11111111000191");
  await expect(page.getByRole("article").getByRole("heading", { level: 2 })).toHaveText("Alfa Renda Fixa");
});

test("copiar link leva para o ativo escolhido", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await preparar(page);
  await linhas(page).filter({ hasText: "Dogecoin" }).getByRole("button", { name: /DOGE/ }).click();
  expect(page.url()).toMatch(/#\/cripto\/dogecoin$/);
  await page.getByRole("button", { name: "Copiar link de Dogecoin" }).click();
  await expect(page.getByText("Link copiado")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/#\/cripto\/dogecoin$/);
});

test("a cópia que vai junto com o site está completa", () => {
  const ler = (n) => JSON.parse(readFileSync(new URL(`../public/dados/${n}.json`, import.meta.url)));
  expect(ler("cripto").length).toBeGreaterThan(800);
  expect(ler("moedas").length).toBeGreaterThan(100);
  expect(ler("b3").length).toBeGreaterThan(400);
});

test("nenhuma largura comum faz a página rolar para o lado", async ({ page }) => {
  await preparar(page);
  await expect(linhas(page)).toHaveCount(14);
  for (const pagina of ["mercados", "planejar", "carteira"]) {
    await page.evaluate((p) => { location.hash = p; }, pagina);
    for (const largura of [320, 360, 390, 640, 768, 820, 1024, 1280, 1920]) {
      await page.setViewportSize({ width: largura, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${pagina} em ${largura}px`).toBeLessThanOrEqual(0);
    }
  }
});
