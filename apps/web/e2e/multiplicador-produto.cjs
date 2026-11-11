/* eslint-disable @typescript-eslint/no-require-imports -- script Node (CommonJS) que usa o Playwright já instalado na máquina */
/**
 * Multiplicador por produto: ANEL ABF usa × 2 (custo CBI), o resto segue o multiplicador do orçamento (× 1,5).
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

  // ANEL ABF DN 100: custo CBI 3,00 × 2 = 6,00 → R$ 6 (com × 1,5 seria R$ 5).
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
  assert.match(texto, /× 1,5\b/, "os outros itens continuam com × 1,5");
  console.log("ok - itens que não são anel continuam com o multiplicador do orçamento (× 1,5)");

  // PARAFUSO 16/80: custo 7,00 (BASE 2026, MSM) × 2 = R$ 14 (parafusos × 2, como os anéis).
  await page.getByPlaceholder(/Buscar item/).fill("parafuso galvanizado 16/80");
  await page.getByRole("button", { name: /^PARAFUSO SEXTAVADO .*16\/80/ }).first().click();
  await page.getByLabel(/^Quantidade/).fill("7");
  await page.getByRole("button", { name: "Adicionar ao orçamento" }).click();
  await page.getByText(/7 UN × R\$ 14,00/).waitFor();
  console.log("ok - parafuso 16/80: 7,00 × 2 = R$ 14,00");

  // Colar de tomada (cadastro novo, FANUEL): DN 100 × 1/2" custo 29,49 (sem desconto) × 1,5 = 44,24 → R$ 45.
  await page.getByPlaceholder(/Buscar item/).fill("colar tomada 100");
  await page.getByRole("button", { name: /^COLAR TOMADA FFD DN 100 X 1\/2"/ }).first().click();
  await page.getByLabel(/^Quantidade/).fill("3");
  await page.getByRole("button", { name: "Adicionar ao orçamento" }).click();
  await page.getByText(/3 UN × R\$ 45,00/).waitFor();
  console.log("ok - colar de tomada aparece no orçamento: DN 100 × 1/2\" 29,49 × 1,5 → R$ 45,00 (sem desconto)");

  // Desconto de 5% no tubo: 298,4441 × 1,5 × 0,95 = 425,28 → R$ 426.
  await page.getByRole("button", { name: /TUBO TK9JGSAZ 100 6000/ }).first().click();
  const opcoes = await page.getByLabel("Desconto (máx. 5%)").locator("option").allInnerTexts();
  assert.deepEqual(opcoes, ["Sem desconto", "1%", "2%", "3%", "4%", "5%"], "desconto só até 5%");
  await page.getByLabel("Desconto (máx. 5%)").selectOption("5");
  await page.getByRole("button", { name: "Salvar item" }).click();
  await page.getByText(/12 M × R\$ 426,00/).waitFor();
  await page.getByText("− 5%").first().waitFor();
  console.log("ok - desconto 5% no item (lista de 0% a 5%): R$ 448 → R$ 426");

  // Multiplicador 1,35 para todos, sem desconto: tubo 298,4441 × 1,35 = 402,9 → R$ 403; anéis e parafusos mantêm × 2.
  await page.getByLabel("Multiplicador para todos:").fill("1,35");
  await page.getByLabel("Desconto:").selectOption("0");
  await page.getByRole("button", { name: "Aplicar em todos" }).click();
  await page.getByText(/recalculado/).waitFor();
  await page.getByText(/12 M × R\$ 403,00/).waitFor();
  await page.getByText(/10 UN × R\$ 6,00/).waitFor();
  await page.getByText(/7 UN × R\$ 14,00/).waitFor();
  assert.equal(await page.getByText("− 5%").count(), 0, "desconto zerado em todos");
  console.log("ok - multiplicador 1,35 para todos (R$ 403,00/m); anéis e parafusos mantêm × 2");

  await b.close();
  console.log("\n7 verificações ok");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
