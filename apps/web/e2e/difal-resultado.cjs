/**
 * DIFAL e resultado líquido no orçamento (13/11/2026).
 * Precisa de um orçamento do e2e-vendas com "ZZ CURVA TESTE DIFAL" (custo 1.000 × 1,5 = R$ 1.500) e
 * "ZZ VALVULA TESTE DIFAL" (custo 600 × 1,5 = R$ 900), frete CIF, UF MT. Passe o id em E2E_ORC.
 */
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const URL_BASE = process.env.E2E_URL ?? "http://localhost:3000";
let n = 0;
const ok = (m) => { n++; console.log("ok", m); };

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 1000 } })).newPage();
  try {
    await page.goto(`${URL_BASE}/entrar`);
    await page.getByLabel("E-mail").fill(process.env.E2E_VENDAS);
    await page.getByLabel("Senha").fill(process.env.E2E_SENHA);
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL(`${URL_BASE}/`);
    await page.goto(`${URL_BASE}/orcamentos/${process.env.E2E_ORC}`);

    // Nota 2.400 · custo 1.600 · PIS 15,60 · COFINS 72 · ICMS 72 · IPI 48,75 (só a curva) · frete 240 · despesas 240 → lucro 111,65
    const quadro = page.locator("details", { hasText: "Resultado líquido" });
    await quadro.getByText("R$ 111,65").first().waitFor();
    await quadro.evaluate((d) => { d.open = true; });
    const t = await quadro.innerText();
    for (const v of ["R$ 2.400,00", "R$ 1.600,00", "R$ 15,60", "R$ 72,00", "R$ 48,75", "R$ 240,00", "DIFAL: zero"]) assert.ok(t.includes(v), `${v} em ${t}`);
    ok("resultado líquido sem DIFAL: R$ 111,65 (IPI só na curva; válvula sem IPI)");

    // Não contribuinte em PE: DIFAL 20,5% − 12% = 8,5% por dentro → 1.500 ÷ 0,915 = 1.639,34 → R$ 1.640; 900 → R$ 984.
    await page.getByLabel("UF").fill("PE");
    await page.getByLabel("Cliente é contribuinte de ICMS?").selectOption("nao");
    await page.getByRole("button", { name: /Salvar/ }).last().click();
    await page.getByText(/1 UN × R\$ 1\.640,00/).waitFor();
    await page.getByText(/1 UN × R\$ 984,00/).waitFor();
    ok("não contribuinte em PE: preços com DIFAL de 8,5% por dentro (R$ 1.640 e R$ 984)");
    const q2 = page.locator("details", { hasText: "Resultado líquido" });
    await q2.getByText("R$ 48,36").first().waitFor();
    await q2.evaluate((d) => { d.open = true; });
    const t2 = await q2.innerText();
    // nota 2.624 → DIFAL 223,04
    assert.ok(t2.includes("R$ 2.624,00") && t2.includes("R$ 223,04") && t2.includes("DIFAL de 8,5%"), t2);
    ok("quadro mostra a linha do DIFAL (R$ 223,04 sobre a nota de R$ 2.624) e o lucro cai para R$ 48,36");

    // Volta para contribuinte: preços originais.
    await page.getByLabel("Cliente é contribuinte de ICMS?").selectOption("sim");
    await page.getByRole("button", { name: /Salvar/ }).last().click();
    await page.getByText(/1 UN × R\$ 1\.500,00/).waitFor();
    await page.getByText(/1 UN × R\$ 900,00/).waitFor();
    ok("contribuinte: preços voltam a R$ 1.500 e R$ 900");

    // Somar impostos, frete, despesas e lucro de 10% no preço (por dentro), MT, CIF, multiplicador 1, cliente
    // CONTRIBUINTE (sem ICMS desde 16/11/2026): curva 0,65+3+3,25+10+10+10 = 36,9% → 1.000 ÷ 0,631 = R$ 1.585;
    // válvula (sem IPI) 33,65% → 600 ÷ 0,6635 = R$ 905.
    await page.getByLabel("Somar impostos, frete, despesas e lucro de 10% nos preços").check();
    await page.getByRole("button", { name: /Salvar/ }).last().click();
    await page.getByText(/1 UN × R\$ 1\.585,00/).waitFor();
    await page.getByText(/1 UN × R\$ 905,00/).waitFor();
    // Conta aberta do item: custo 1.000 + impostos 109,37 (sem ICMS) + frete 158,50 + despesas 158,50 + lucro 158,63 (10%) = 1.585
    await page.getByText(/custo R\$ 1\.000,00 \+ impostos R\$ 109,37 \+ frete R\$ 158,50 \+ despesas R\$ 158,50 \+ lucro R\$ 158,63 \(10%\) = R\$ 1\.585,00/).waitFor();
    const q3 = page.locator("details", { hasText: "Resultado líquido" });
    await q3.evaluate((d) => { d.open = true; });
    const t3 = await q3.innerText();
    assert.ok(t3.includes("já estão somados nos preços") && /10(,0)?% da nota/.test(t3) && t3.includes("cliente contribuinte: sem ICMS"), t3);
    ok("cliente contribuinte: sem ICMS no preço (R$ 1.585 e R$ 905), lucro 10% da nota");

    // PDF não mostra o resultado (só os preços).
    await page.goto(`${URL_BASE}/mais/impostos`);
    await page.getByRole("heading", { name: "Impostos e custos" }).waitFor();
    assert.equal(await page.getByRole("button", { name: "Salvar" }).count(), 0, "vendas não salva impostos");
    assert.equal(await page.getByRole("textbox", { name: "PE", exact: true }).inputValue(), "20,5");
    ok("tela de impostos: vendas vê e não altera; PE 20,5%");
    console.log(`difal-resultado: ${n} verificações ok`);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
