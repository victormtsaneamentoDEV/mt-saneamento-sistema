// Licitações: a tela mostra os editais gravados pela coleta (aqui um de teste, ZZ-E2E, inserido pela bateria),
// com prazo, valor e itens que interessam; "Tenho interesse" leva para a aba de interesse e dá para voltar.
// Uso: E2E_SENHA=... E2E_VENDAS=... node e2e/licitacoes.cjs
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const URL_BASE = process.env.E2E_URL ?? "http://localhost:3000";
let n = 0;
const ok = (m) => { n++; console.log("ok", m); };

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  try {
    await page.goto(`${URL_BASE}/entrar`);
    await page.getByLabel("E-mail").fill(process.env.E2E_VENDAS);
    await page.getByLabel("Senha").fill(process.env.E2E_SENHA);
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL(`${URL_BASE}/`);

    await page.goto(`${URL_BASE}/mais`);
    await page.getByRole("link", { name: /Licitações \(alerta do PNCP\)/ }).click();
    await page.getByRole("heading", { name: "Licitações" }).waitFor();
    const cartao = page.locator("div").filter({ hasText: "ZZ LICITAÇÃO TESTE E2E" }).last();
    await cartao.waitFor();
    await page.getByText("VALVULA GAVETA FERRO FUNDIDO DN 100 ZZ").waitFor();
    await page.getByText(/encerra em \d+ dias/).first().waitFor();
    assert.equal(await page.getByRole("link", { name: /Ver edital no PNCP/ }).first().getAttribute("href"), "https://pncp.gov.br/app/editais/00000000000000/2026/999999");
    ok("licitação aparece em Novas com prazo, itens e link do PNCP");

    await page.getByPlaceholder("Buscar (objeto, cidade, órgão)").fill("ZZ LICITAÇÃO");
    await page.getByRole("button", { name: "Filtrar" }).click();
    await page.waitForURL(/q=ZZ/);
    await page.getByText("ZZ LICITAÇÃO TESTE E2E").waitFor();
    ok("busca pelo objeto");

    await page.getByRole("button", { name: "Tenho interesse" }).first().click();
    await page.getByText("ZZ LICITAÇÃO TESTE E2E").waitFor({ state: "detached" });
    await page.getByRole("link", { name: "Tenho interesse" }).click();
    await page.getByText("ZZ LICITAÇÃO TESTE E2E").waitFor();
    ok("“Tenho interesse” leva para a aba de interesse");

    await page.getByRole("button", { name: "Voltar para novas" }).first().click();
    await page.getByText("ZZ LICITAÇÃO TESTE E2E").waitFor({ state: "detached" });
    ok("volta para novas");
    console.log(`licitacoes: ${n} verificações ok`);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
