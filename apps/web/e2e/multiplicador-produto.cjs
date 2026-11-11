/* eslint-disable @typescript-eslint/no-require-imports -- script Node (CommonJS) que usa o Playwright já instalado na máquina */
/**
 * Multiplicador por produto: ANEL ABF usa × 2 (custo CBI), o resto segue o multiplicador do orçamento (÷ 0,60 = 1,6667).
 * Roda depois do fase3-orcamento.cjs (usa o orçamento de teste do cliente "ZZ CLIENTE TESTE E2E", versão atual).
 *   E2E_URL=... E2E_SENHA=... E2E_VENDAS=... node e2e/multiplicador-produto.cjs
 */
const { chromium, devices } = require("playwright");
const assert = require("node:assert/strict");

const URL_BASE = process.env.E2E_URL ?? "http://localhost:3000";
const { E2E_SENHA: SENHA, E2E_VENDAS: VENDAS } = process.env;

(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext({ ...devices["iPhone 13"] })).newPage();
  await page.goto(`${URL_BASE}/entrar`);
  await page.getByLabel("E-mail").fill(VENDAS);
  await page.getByLabel("Senha").fill(SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(`${URL_BASE}/`);
  await page.goto(`${URL_BASE}/orcamentos?q=zz cliente`);
  await page.getByRole("link", { name: /ZZ CLIENTE TESTE E2E/ }).first().click();
  await page.waitForURL(/\/orcamentos\/\d+$/);

  // ANEL ABF DN 100: custo CBI 3,00 × 2 = 6,00 → R$ 6 (com ÷ 0,60 seria R$ 5).
  await page.getByPlaceholder(/Buscar item/).fill("anel abf dn 100");
  await page.getByRole("button", { name: /^ANEL ABF DN 100\b/ }).first().click();
  await page.getByLabel(/^Quantidade/).fill("10");
  await page.getByRole("button", { name: "Adicionar ao orçamento" }).click();
  await page.getByText(/10 UN × R\$ 6,00/).waitFor();
  await page.getByText(/custo R\$ 3,00 × 2\b/).waitFor();
  console.log("ok - anel ABF DN 100: custo R$ 3,00 × 2 = R$ 6,00 (multiplicador do produto)");

  // ANEL ABF DN 125: 3,99 × 2 = 7,98 → arredonda para R$ 8.
  await page.getByPlaceholder(/Buscar item/).fill("anel abf dn 125");
  await page.getByRole("button", { name: /^ANEL ABF DN 125\b/ }).first().click();
  await page.getByLabel(/^Quantidade/).fill("1");
  await page.getByRole("button", { name: "Adicionar ao orçamento" }).click();
  await page.getByText(/1 UN × R\$ 8,00/).waitFor();
  console.log("ok - anel ABF DN 125: 3,99 × 2 = 7,98 → arredondado para cima R$ 8,00");

  const texto = await page.locator("main").innerText();
  assert.match(texto, /× 1,6667/, "os outros itens continuam com ÷ 0,60 (1,6667)");
  console.log("ok - itens que não são anel continuam com o multiplicador do orçamento (÷ 0,60 = 1,6667)");
  await b.close();
  console.log("\n3 verificações ok");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
