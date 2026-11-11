/* eslint-disable @typescript-eslint/no-require-imports -- script Node (CommonJS) que usa o Playwright já instalado na máquina */
/**
 * Botão "Ajuste" da ficha do produto: editar cadastro e valor (Vendas/Gerente/Admin) e ajustar quantidade (Estoque).
 * Usa o produto de TESTE ZZ-TESTE-E2E-1 (com 10 UN na PAM) — prepare antes e apague depois.
 *   E2E_URL=... E2E_SENHA=... E2E_VENDAS=... E2E_ESTOQUE=... node e2e/ajuste-produto.cjs
 */
const { chromium, devices } = require("playwright");
const assert = require("node:assert/strict");

const URL_BASE = process.env.E2E_URL ?? "http://localhost:3000";
const { E2E_SENHA: SENHA, E2E_VENDAS: VENDAS, E2E_ESTOQUE: ESTOQUE } = process.env;
const CODIGO = "ZZ-TESTE-E2E-1";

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

  // Vendas: edita nome, DN, mínimo e valor.
  {
    const ctx = await navegador.newContext({ ...devices["iPhone 13"] });
    const page = await ctx.newPage();
    await entrar(page, VENDAS);
    await page.goto(`${URL_BASE}/estoque/${CODIGO}`);
    await page.getByRole("link", { name: /Ajuste: editar nome, valor e cadastro/ }).click();
    await page.waitForURL(/\/ajustar$/);
    await page.getByLabel("Nome (descrição)").fill("zz produto de teste e2e renomeado");
    await page.getByLabel("DN").fill("150");
    await page.getByLabel("Estoque mínimo").fill("2");
    await page.getByLabel("IPI (%)").fill("6,5");
    await page.getByRole("button", { name: "Salvar cadastro" }).click();
    await page.getByText("Escolha a categoria.").waitFor(); // o produto de teste nasce sem categoria
    await page.getByLabel("Categoria").selectOption({ label: "ANEL ABF" });
    assert.ok(await page.getByLabel("Unidade").isDisabled(), "unidade travada com lançamentos");
    await page.getByRole("button", { name: "Salvar cadastro" }).click();
    await page.getByText("Cadastro salvo.").waitFor();
    ok("vendas renomeia, muda DN e mínimo (unidade travada porque já tem lançamento)");

    await page.getByLabel("Novo valor (R$, com IPI)").fill("10");
    await page.getByRole("button", { name: "Salvar novo valor" }).click();
    await page.getByText("Diga de onde veio o valor").waitFor();
    await page.getByLabel("De onde veio o valor").fill("Teste E2E");
    await page.getByRole("button", { name: "Salvar novo valor" }).click();
    await page.getByText("Valor atualizado.").waitFor();
    await page.getByText(/Teste E2E — alterado por/).waitFor();
    ok("novo valor exige a origem e entra no histórico com quem alterou");

    await page.goto(`${URL_BASE}/estoque/${CODIGO}`);
    const ficha = await page.locator("main").innerText();
    assert.match(ficha, /ZZ PRODUTO DE TESTE E2E RENOMEADO/);
    assert.match(ficha, /mínimo 2/);
    assert.match(ficha, /R\$\s10,00/); // unitário
    assert.match(ficha, /R\$\s100,00/); // 10 UN × R$ 10
    assert.match(ficha, /IPI 6,5%/); // alíquota do produto na divisão sem IPI / IPI
    ok("ficha mostra o nome novo (em maiúsculas), o mínimo e o valor (10 un × R$ 10 = R$ 100) e o IPI 6,5%");
    await ctx.close();
  }

  // Estoque: só ajuste de quantidade, sem editar cadastro nem ver valor.
  {
    const ctx = await navegador.newContext({ ...devices["iPhone 13"] });
    const page = await ctx.newPage();
    await entrar(page, ESTOQUE);
    await page.goto(`${URL_BASE}/estoque/${CODIGO}`);
    await page.getByRole("link", { name: "Ajuste", exact: true }).click();
    await page.waitForURL(/\/ajustar$/);
    await page.getByRole("link", { name: /Ajuste \(\+\)/ }).waitFor();
    await page.getByRole("link", { name: /Trocar marca/ }).waitFor();
    assert.equal(await page.getByLabel("Nome (descrição)").count(), 0);
    assert.equal(await page.getByText(/R\$/).count(), 0);
    await page.getByText(/alterados por Admin, Gerente ou Vendas/).waitFor();
    ok("estoque vê só o ajuste de quantidade (sem cadastro e sem valores)");
    await page.getByRole("link", { name: /Ajuste \(−\)/ }).click();
    await page.waitForURL(/tipo=AJUSTE_SAIDA/);
    ok("ajuste (−) abre o lançamento com motivo");
    await ctx.close();
  }

  await navegador.close();
  console.log(`\n${n} verificações ok`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
