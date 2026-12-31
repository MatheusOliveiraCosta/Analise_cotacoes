import { expect, test } from "@playwright/test";

// Preços escolhidos para dar para conferir a conta de cabeça.
const LISTAS = {
  cripto: [{ i: "bitcoin", n: "Bitcoin", c: "BTC", p: 1000, b: "BTCUSDT" }],
  b3: [{ i: "MXRF11", n: "Maxi Renda FII", k: "FII", p: 10 }],
  moedas: [{ i: "USD", n: "Dólar americano", p: 5 }],
};
async function abrirCom(page, carteira, metas, listas = {}) {
  await page.route(/^https:\/\//, (r) => r.abort());
  for (const [nome, json] of Object.entries({ ...LISTAS, ...listas })) {
    await page.route(`**/dados/${nome}.json`, (r) => (json ? r.fulfill({ json, headers: { "access-control-allow-origin": "*" } }) : r.fulfill({ status: 404 })));
  }
  await page.addInitScript(([c, m]) => {
    localStorage.setItem("carteira", JSON.stringify(c));
    localStorage.setItem("metas", JSON.stringify(m));
  }, [Object.entries(carteira).map(([id, quantidade]) => ({ id, quantidade })), metas]);
  await page.goto("/#carteira");
}
const secao = (page) => page.getByRole("region", { name: "Suas metas" });
const linha = (page, nome) => secao(page).getByRole("listitem").filter({ hasText: nome });

test("mostra quanto cada tipo está acima ou abaixo da meta, e acompanha o preço ao vivo", async ({ page }) => {
  let corretora;
  await page.routeWebSocket(/binance/, (ws) => { corretora = ws; });
  await abrirCom(page, { "c:bitcoin": 0.5, "b:MXRF11": 150 }, { CRIPTO: 40, FII: 50, ETF: 10 }); // R$ 2.500 e R$ 1.500
  await expect(linha(page, "Criptomoedas")).toContainText("22,5 pontos acima da meta");
  await expect(linha(page, "Criptomoedas")).toContainText(/Hoje: 62,5% \(R\$\s2\.500,00\)/);
  await expect(linha(page, "Criptomoedas")).toContainText(/Meta: 40% \(R\$\s1\.600,00\)/);
  await expect(linha(page, "Fundos imobiliários")).toContainText("12,5 pontos abaixo da meta");
  await expect(linha(page, "ETFs")).toContainText("10 pontos abaixo da meta");
  await expect(secao(page)).toContainText(/Um ponto é 1% da carteira, que hoje dá R\$\s40,00/);
  await expect.poll(() => !!corretora).toBe(true);
  corretora.send(JSON.stringify([{ s: "BTCUSDT", c: "400", o: "400" }])); // R$ 1.000 de R$ 2.500
  await expect(linha(page, "Criptomoedas")).toContainText("Na meta");
});

test("um tipo que está na carteira e não tem meta também aparece", async ({ page }) => {
  await page.routeWebSocket(/binance/, () => {});
  await abrirCom(page, { "m:USD": 100, "b:MXRF11": 50 }, { FII: 100 });
  await expect(linha(page, "Moedas")).toContainText("50 pontos acima da meta");
  await expect(linha(page, "Moedas")).toContainText("Meta: 0%");
});

test("se falta preço ou cotação, mostra só as metas e diz por que não comparou", async ({ page }) => {
  await page.routeWebSocket(/binance/, () => {});
  await abrirCom(page, { "c:bitcoin": 0.5, "b:MXRF11": 150 }, { CRIPTO: 40, FII: 60 }, { moedas: null });
  await expect(secao(page)).toContainText("Não dá para comparar com a carteira agora");
  await expect(linha(page, "Criptomoedas")).toContainText("40%");
  await expect(secao(page).getByText("da meta")).toHaveCount(0);
  await expect(secao(page)).not.toContainText("R$");
});

test("com a carteira vazia, diz o que falta para comparar", async ({ page }) => {
  await page.routeWebSocket(/binance/, () => {});
  await abrirCom(page, {}, { CRIPTO: 40, FII: 60 });
  await expect(secao(page)).toContainText("Adicione os seus ativos para comparar a carteira com a meta.");
});
