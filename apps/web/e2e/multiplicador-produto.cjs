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

  // PARAFUSO 16/80: custo 7,00 (MSM, conjunto c/ porca e 2 arruelas) × 1,6 = 11,20 → R$ 12 (parafusos × 1,6 desde 12/11/2026).
  await page.getByPlaceholder(/Buscar item/).fill("parafuso galvanizado 16/80");
  await page.getByRole("button", { name: /^PARAFUSO SEXTAVADO .*16\/80/ }).first().click();
  await page.getByLabel(/^Quantidade/).fill("7");
  await page.getByRole("button", { name: "Adicionar ao orçamento" }).click();
  await page.getByText(/7 UN × R\$ 12,00/).waitFor();
  console.log("ok - parafuso 16/80: 7,00 × 1,6 = 11,20 → R$ 12,00");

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

  // Multiplicador 1,35 para todos: cada item mantém o seu desconto (tubo com 5%: 298,4441 × 1,35 × 0,95 = 382,75 → R$ 383);
  // anéis (× 2) e parafusos (× 1,6) mantêm o multiplicador próprio.
  await page.getByLabel("Multiplicador para todos:").fill("1,35");
  await page.getByRole("button", { name: "Aplicar multiplicador" }).click();
  // Itens com multiplicador diferente: o sistema pergunta antes de trocar.
  await page.getByText(/Trocar o multiplicador de \d+ ite(m|ns) para 1,35\?/).waitFor();
  await page.getByRole("button", { name: "Trocar multiplicador" }).click();
  await page.getByText(/Multiplicador aplicado/).waitFor();
  await page.getByText(/12 M × R\$ 383,00/).waitFor();
  await page.getByText(/10 UN × R\$ 6,00/).waitFor();
  await page.getByText(/7 UN × R\$ 12,00/).waitFor();
  await page.getByText("− 5%").first().waitFor();
  console.log("ok - multiplicador 1,35 para todos mantém o desconto de cada item (tubo R$ 383); anéis (× 2) e parafusos (× 1,6) mantêm o deles");

  // Caso da proposta Ceres: item com multiplicador próprio (tubo × 1,45, sem desconto) + desconto de 5% para todos.
  // O desconto tem que ABAIXAR o preço e manter o × 1,45 do item: 298,4441 × 1,45 = 432,74 → R$ 433; com 5% = 411,10 → R$ 412.
  await page.getByRole("button", { name: /TUBO TK9JGSAZ 100 6000/ }).first().click();
  await page.getByLabel("Multiplicador", { exact: true }).fill("1,45");
  await page.getByLabel("Desconto (máx. 5%)").selectOption("0");
  await page.getByRole("button", { name: "Salvar item" }).click();
  await page.getByText(/12 M × R\$ 433,00/).waitFor();
  await page.getByLabel("Desconto para todos:").selectOption("5");
  await page.getByRole("button", { name: "Aplicar desconto" }).click();
  await page.getByText(/Desconto de 5% aplicado/).waitFor();
  await page.getByText(/12 M × R\$ 412,00/).waitFor();
  await page.getByText(/custo R\$ 298,44 × 1,45\b/).waitFor();
  await page.getByText(/10 UN × R\$ 6,00/).waitFor(); // anel: 3 × 2 × 0,95 = 5,70 → R$ 6
  await page.getByText(/7 UN × R\$ 11,00/).waitFor(); // parafuso: 7 × 1,6 × 0,95 = 10,64 → R$ 11
  console.log("ok - desconto 5% para todos abaixa o preço e mantém o multiplicador de cada item (tubo × 1,45: R$ 433 → R$ 412)");

  // Tirar o desconto de todos volta ao preço sem desconto, ainda com × 1,45 no tubo.
  await page.getByLabel("Desconto para todos:").selectOption("0");
  await page.getByRole("button", { name: "Aplicar desconto" }).click();
  await page.getByText(/Desconto retirado/).waitFor();
  await page.getByText(/12 M × R\$ 433,00/).waitFor();
  assert.equal(await page.getByText("− 5%").count(), 0, "desconto zerado em todos");
  console.log("ok - desconto 0% para todos volta ao preço cheio, mantendo × 1,45 no tubo");

  await b.close();
  console.log("\n9 verificações ok");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
