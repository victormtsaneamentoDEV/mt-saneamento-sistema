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
// Salva o cabeçalho e espera terminar (sem isso, um "Salvar" seguido de outro se perde quando o preço não muda).
async function salvar(page) {
  await page.getByRole("button", { name: /Salvar cliente/ }).click();
  await page.getByRole("button", { name: "Salvando…" }).waitFor({ timeout: 3000 }).catch(() => {});
  await page.getByRole("button", { name: "Salvar cliente e condições" }).waitFor();
}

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
    for (const v of ["R$ 2.400,00", "R$ 1.600,00", "R$ 15,60", "R$ 72,00", "R$ 48,75", "R$ 240,00"]) assert.ok(t.includes(v), `${v} em ${t}`);
    ok("resultado líquido sem DIFAL: R$ 111,65 (IPI só na curva; válvula sem IPI)");

    // Não contribuinte em PE: sem DIFAL desde 16/11/2026 — preços não mudam (o ICMS só pesa com os encargos ligados).
    await page.getByLabel("UF").fill("PE");
    await page.getByLabel("Cliente é contribuinte de ICMS?").selectOption("nao");
    await salvar(page);
    const q2 = page.locator("details", { hasText: "Resultado líquido" });
    await q2.getByText("ICMS no preço").first().waitFor();
    await page.getByText(/1 UN × R\$ 1\.500,00/).waitFor();
    await page.getByText(/1 UN × R\$ 900,00/).waitFor();
    await q2.evaluate((d) => { d.open = true; });
    const t2 = await q2.innerText();
    assert.ok(!t2.includes("DIFAL de") && t2.includes("R$ 111,65"), t2);
    ok("não contribuinte em PE: sem DIFAL, preços continuam R$ 1.500 e R$ 900");

    // Volta para contribuinte: preços originais.
    await page.getByLabel("Cliente é contribuinte de ICMS?").selectOption("sim");
    await salvar(page);
    await page.getByText(/1 UN × R\$ 1\.500,00/).waitFor();
    await page.getByText(/1 UN × R\$ 900,00/).waitFor();
    ok("contribuinte: preços voltam a R$ 1.500 e R$ 900");

    // Somar impostos, frete, despesas e lucro de 10% no preço (por dentro), MT, CIF, multiplicador 1, cliente
    // CONTRIBUINTE (sem ICMS desde 16/11/2026): curva 0,65+3+3,25+10+10+10 = 36,9% → 1.000 ÷ 0,631 = R$ 1.585;
    // válvula (sem IPI) 33,65% → 600 ÷ 0,6635 = R$ 905.
    await page.getByLabel("Somar impostos, frete, despesas e lucro de 10% nos preços").check();
    await salvar(page);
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
    assert.equal(await page.getByRole("textbox", { name: "PIS (%)" }).inputValue(), "0,65");
    assert.equal(await page.getByRole("textbox", { name: "PE", exact: true }).count(), 0, "ICMS por estado não aparece (DIFAL fora do preço)");
    ok("tela de impostos: vendas vê e não altera; PIS 0,65%; sem tabela de ICMS por estado");
    // Tabela PAM CIF vigente: seção "Custo do estoque" (vendas vê, não grava).
    await page.goto(`${URL_BASE}/mais/tabelas/${process.env.E2E_TABELA_CIF ?? 7}`);
    await page.getByRole("heading", { name: "Custo do estoque" }).waitFor();
    // Custo pode diferir da tabela quando o Victor manda usar o valor da nota (ex.: JDTA DN 80, 17/11/2026):
    // a seção mostra "já está igual" ou a lista das diferenças; Vendas nunca tem o botão de atualizar.
    assert.equal(await page.getByRole("button", { name: /Atualizar custo/ }).count(), 0, "vendas não atualiza custo");
    ok("tabela PAM CIF vigente: seção Custo do estoque, sem botão para Vendas");
    console.log(`difal-resultado: ${n} verificações ok`);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
