import { expect, test } from "@playwright/test";

// Preços escolhidos para dar para conferir a conta de cabeça.
const LISTAS = {
  cripto: [{ i: "bitcoin", n: "Bitcoin", c: "BTC", p: 1000, b: "BTCUSDT" }],
  b3: [{ i: "MXRF11", n: "Maxi Renda FII", k: "FII", p: 10 }],
  moedas: [{ i: "USD", n: "Dólar americano", p: 5 }],
};
async function abrirCom(page, { carteira = { "c:bitcoin": 0.5, "b:MXRF11": 150 }, metas = { CRIPTO: 40, FII: 60 }, listas = {} } = {}) { // R$ 2.500 e R$ 1.500
  await page.route(/^https:\/\//, (r) => r.abort());
  await page.routeWebSocket(/binance/, () => {});
  for (const [nome, json] of Object.entries({ ...LISTAS, ...listas })) {
    await page.route(`**/dados/${nome}.json`, (r) => (json ? r.fulfill({ json, headers: { "access-control-allow-origin": "*" } }) : r.fulfill({ status: 404 })));
  }
  await page.addInitScript(([c, m]) => {
    localStorage.setItem("carteira", JSON.stringify(c));
    if (m) localStorage.setItem("metas", JSON.stringify(m));
  }, [Object.entries(carteira).map(([id, quantidade]) => ({ id, quantidade })), metas]);
  await page.goto("/#carteira");
}
const secao = (page) => page.getByRole("region", { name: "Simulador" });
const campo = (page) => secao(page).getByLabel("Quanto você colocaria?");
const linha = (page, nome) => secao(page).getByRole("listitem").filter({ hasText: nome });

test("mostra quanto cada tipo recebe e como a carteira fica", async ({ page }) => {
  await abrirCom(page);
  await expect(campo(page)).toHaveValue(""); // nada sugerido
  await expect(secao(page).getByRole("listitem")).toHaveCount(0);
  await campo(page).fill("1.000");
  await expect(linha(page, "Fundos imobiliários")).toContainText(/Recebe R\$\s1\.000,00/);
  await expect(linha(page, "Fundos imobiliários")).toContainText("De 37,5% para 50%");
  await expect(linha(page, "Criptomoedas")).toContainText("Não recebe nada");
  await expect(linha(page, "Criptomoedas")).toContainText("De 62,5% para 50%");
  await expect(secao(page).getByRole("status")).toContainText("chega mais perto da sua meta, mas ainda não fica igual a ela");
  await campo(page).fill("2250");
  await expect(secao(page).getByRole("status")).toContainText("fica igual à sua meta");
});

test("avisa quando o valor não serve, e não mostra conta nenhuma", async ({ page }) => {
  await abrirCom(page);
  for (const texto of ["mil", "0", "10,555"]) {
    await campo(page).fill(texto);
    await expect(secao(page)).toContainText("Escreva um valor maior que zero, como 200 ou 150,50.");
    await expect(campo(page)).toHaveAttribute("aria-invalid", "true");
    await expect(secao(page).getByRole("listitem")).toHaveCount(0);
  }
});

test("simular não muda a carteira, as metas nem guarda o valor", async ({ page }) => {
  await abrirCom(page);
  const guardado = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
  const antes = await guardado();
  await campo(page).fill("1000");
  await expect(secao(page).getByRole("listitem")).toHaveCount(2);
  expect(await guardado()).toBe(antes);
});

test("só aparece quando dá para comparar a carteira com a meta", async ({ page }) => {
  await abrirCom(page, { metas: null });
  await expect(page.getByRole("region", { name: "Suas metas" })).toContainText("Você ainda não definiu metas.");
  await expect(secao(page)).toHaveCount(0);
});

test("sem a cotação do dólar, não simula com um total inventado", async ({ page }) => {
  await abrirCom(page, { listas: { moedas: null } });
  await expect(page.getByRole("region", { name: "Suas metas" })).toContainText("Não dá para comparar com a carteira agora");
  await expect(secao(page)).toHaveCount(0);
});
