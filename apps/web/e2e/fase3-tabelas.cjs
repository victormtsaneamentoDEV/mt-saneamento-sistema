/* eslint-disable @typescript-eslint/no-require-imports -- script Node (CommonJS) que usa o Playwright já instalado na máquina */
/**
 * Fase 3 (tabelas de preço) no navegador. Não altera os preços vigentes:
 *  - reenviar a tabela real → recusada ("já foi importada");
 *  - importar uma tabela de TESTE com data de 2020 (nunca vira vigente).
 *   E2E_SENHA=... E2E_VENDAS=... E2E_ESTOQUE=... E2E_TABELA_REAL=... E2E_TABELA_TESTE=... node e2e/fase3-tabelas.cjs [prints]
 */
const { chromium, devices } = require("playwright");
const assert = require("node:assert/strict");

const URL_BASE = process.env.E2E_URL ?? "http://localhost:3000";
const { E2E_SENHA: SENHA, E2E_VENDAS: VENDAS, E2E_ESTOQUE: ESTOQUE, E2E_TABELA_REAL: REAL, E2E_TABELA_TESTE: TESTE } = process.env;
const PRINTS = process.argv[2];
const print = async (page, nome) => PRINTS && page.screenshot({ path: `${PRINTS}/${nome}.png` });

async function entrar(page, email) {
  await page.goto(`${URL_BASE}/entrar`);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(`${URL_BASE}/`);
}

async function main() {
  const navegador = await chromium.launch();
  let n = 0;
  const ok = (m) => (n++, console.log(`ok - ${m}`));

  {
    const ctx = await navegador.newContext({ ...devices["iPhone 13"] });
    const page = await ctx.newPage();
    await entrar(page, VENDAS);
    await page.goto(`${URL_BASE}/mais`);
    await page.getByRole("link", { name: "Tabelas de preço (PAM)" }).click();
    await page.getByText("PAM CIF · 01/09/2026").waitFor();
    assert.equal(await page.getByText("vigente", { exact: true }).count(), 2);
    ok("lista as tabelas; CIF e FOB de 01/09/2026 vigentes");

    await page.getByPlaceholder(/Código SAP ou descrição/).fill("TK10JGSAZ 80 6000");
    await page.getByText("cód. E344605-02", { exact: false }).first().waitFor();
    await page.getByText("R$ 294,43").first().waitFor();
    await print(page, "f3-01-consulta");
    ok("consulta de preço vigente (TK10 80 CIF R$ 294,43)");

    await page.getByText("R$ 294,43").first().click();
    await page.getByText("Histórico (com IPI)").waitFor();
    await page.getByText("R$ 472,00").first().waitFor(); // ceil(294,4277 × 1,6)
    await page.getByText("26/02/2025 · CIF").waitFor();
    await print(page, "f3-02-historico");
    ok("histórico do item desde 26/02/2025 e preço de venda × 1,6 (R$ 472,00)");

    await page.goto(`${URL_BASE}/mais/tabelas`);
    await page.locator('input[type="file"]').setInputFiles(REAL);
    await page.getByRole("button", { name: "Importar tabela" }).click();
    await page.getByText(/já foi importada/).waitFor({ timeout: 60000 });
    ok("reenviar a mesma tabela da PAM é recusado (não duplica)");

    await page.locator('input[type="file"]').setInputFiles(TESTE);
    await page.getByRole("button", { name: "Importar tabela" }).click();
    await page.getByText("Tabela importada: 2 itens.").waitFor({ timeout: 60000 });
    await page.getByText("PAM CIF · 01/01/2020").waitFor();
    await print(page, "f3-03-importada");
    ok("importa tabela nova pelo site (detectou CIF e a data sozinho)");

    await page.goto(`${URL_BASE}/mais/tabelas`);
    await page.getByText("PAM CIF · 01/01/2020").waitFor();
    assert.equal(await page.getByText("vigente", { exact: true }).count(), 2);
    ok("tabela de 2020 não virou vigente (vigente continua a de 01/09/2026)");

    await page.goto(`${URL_BASE}/mais/tabelas?q=E2E`);
    await page.getByText("Nenhum preço encontrado.").waitFor();
    ok("itens da tabela antiga não aparecem na consulta de preço vigente");

    await page.getByText("PAM CIF · 01/09/2026").click();
    await page.getByText(/5\.228 itens mudaram de preço \(média \+2,9%\) · 26 novos/).waitFor();
    await page.getByRole("link", { name: "Subiram (5.178)" }).waitFor();
    await page.getByText("Mostrando os 100 que mais subiram de 5.178.").waitFor();
    await page.getByRole("link", { name: "Novos (26)" }).click();
    await page.waitForURL(/ver=novos/);
    assert.equal(await page.locator("a[href^='/mais/tabelas/preco/']").count(), 26);
    await print(page, "f3-04-diferencas");
    ok("o que mudou: 5.228 alterados (média +2,9%), 26 novos — números do banco, sem o limite de 1.000");
    await ctx.close();
  }

  {
    const ctx = await navegador.newContext({ ...devices["iPhone 13"] });
    const page = await ctx.newPage();
    await entrar(page, ESTOQUE);
    await page.goto(`${URL_BASE}/mais`);
    assert.equal(await page.getByRole("link", { name: /Tabelas de preço/ }).count(), 0);
    await page.goto(`${URL_BASE}/mais/tabelas`);
    await page.waitForURL(/\/mais$/);
    ok("estoque não vê as tabelas de preço");
    await ctx.close();
  }

  await navegador.close();
  console.log(`\n${n} verificações OK`);
}

main().catch((e) => {
  console.error("FALHOU:", e.message.split("\n").slice(0, 4).join("\n"));
  process.exit(1);
});
