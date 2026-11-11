/* eslint-disable @typescript-eslint/no-require-imports -- script Node (CommonJS) que usa o Playwright já instalado na máquina */
/**
 * Teste de ponta a ponta no navegador (celular), contra o Supabase de verdade.
 * Precisa de dois usuários de teste já liberados (um Vendas, um Estoque) com a mesma senha:
 *   E2E_URL=http://localhost:3000 E2E_SENHA=... E2E_VENDAS=... E2E_ESTOQUE=... node e2e/fluxo.cjs [pasta-prints]
 */
const { chromium, devices } = require("playwright");
const assert = require("node:assert/strict");

const URL_BASE = process.env.E2E_URL ?? "http://localhost:3000";
const SENHA = process.env.E2E_SENHA;
const VENDAS = process.env.E2E_VENDAS;
const ESTOQUE = process.env.E2E_ESTOQUE;
const PRINTS = process.argv[2];

async function print(page, nome) {
  if (PRINTS) await page.screenshot({ path: `${PRINTS}/${nome}.png`, fullPage: false });
}

async function entrar(page, email, senha) {
  await page.goto(`${URL_BASE}/entrar`);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
}

async function main() {
  const navegador = await chromium.launch();
  const resultados = [];
  const ok = (msg) => {
    resultados.push(msg);
    console.log(`ok - ${msg}`);
  };

  // 1) Sem login → Entrar; senha errada → mensagem em português.
  {
    const ctx = await navegador.newContext({ ...devices["iPhone 13"] });
    const page = await ctx.newPage();
    await page.goto(`${URL_BASE}/estoque`);
    assert.match(page.url(), /\/entrar\?voltar=%2Festoque/);
    ok("sem login vai para Entrar");
    await print(page, "01-entrar");
    await entrar(page, VENDAS, "senha-errada-123");
    await page.getByText("E-mail ou senha incorretos.").locator("visible=true").waitFor();
    ok("senha errada mostra mensagem em português");
    await page.goto(`${URL_BASE}/cadastro`);
    await page.getByRole("button", { name: "Criar cadastro" }).click();
    await page.getByText("Celular com DDD").locator("visible=true").waitFor();
    ok("cadastro valida os campos antes de enviar");
    await print(page, "02-cadastro");
    await ctx.close();
  }

  // 2) Vendas: vê valor em estoque, busca, filtros, ficha com custo e histórico.
  {
    const ctx = await navegador.newContext({ ...devices["iPhone 13"] });
    const page = await ctx.newPage();
    await entrar(page, VENDAS, SENHA);
    await page.getByText("Resumo do mês").locator("visible=true").waitFor();
    const valor = await page.getByText("Valor em estoque (custo com IPI)").locator("xpath=following-sibling::p[1]").textContent();
    assert.match(valor?.trim() ?? "", /^R\$ [\d.]+,\d\d$/); // o valor muda com o estoque; aqui só se confere que aparece
    ok(`vendas vê o valor em estoque (${valor?.trim()})`);
    await print(page, "03-inicio-vendas");

    await page.getByRole("navigation", { name: "Principal" }).first().getByRole("link", { name: "Estoque" }).click();
    await page.getByPlaceholder("Código, descrição, DN ou categoria").fill("valvula euro 23");
    await page.waitForURL(/q=valvula/);
    await page.getByText(/\d+ produtos?/).locator("visible=true").waitFor();
    const contagem = await page.getByText(/^\d+ produtos?$/).locator("visible=true").textContent();
    assert.ok(Number(contagem.split(" ")[0]) > 0, "busca sem acento achou VÁLVULA");
    ok(`busca sem acento e com várias palavras (${contagem})`);
    await print(page, "04-busca");

    // Desde 11/11/2026 não há saldo negativo (a curva C45 FF DN 80 teve a marca corrigida).
    await page.goto(`${URL_BASE}/estoque?filtro=NEGATIVO`);
    await page.getByText(/^0 produtos?$/).locator("visible=true").waitFor();
    ok("filtro Negativo: nenhum produto negativo");
    await page.goto(`${URL_BASE}/estoque?q=curva c45 ff 80`);
    await page.getByText("CURVA C45 FF- DN 80").locator("visible=true").first().click();
    await page.getByText("Saldo por marca").locator("visible=true").waitFor();
    await page.getByText("Valor unitário (c/ IPI)").locator("visible=true").waitFor();
    await page.getByText("Histórico").locator("visible=true").waitFor();
    await page.getByText(/Saída · PAM/).locator("visible=true").first().waitFor();
    ok("ficha do produto: saldo por marca, custo e histórico");
    await print(page, "05-ficha-vendas");

    await page.goto(`${URL_BASE}/mais/pendencias`);
    await page.waitForURL(/\/mais$/);
    ok("vendas não abre Pendências do cadastro (só Admin e Estoque)");
    await page.goto(`${URL_BASE}/mais/usuarios`);
    assert.match(page.url(), /\/mais$/);
    ok("vendas não abre a tela de usuários (só Admin)");
    await ctx.close();
  }

  // 3) Estoque: NÃO vê custo em lugar nenhum.
  {
    const ctx = await navegador.newContext({ ...devices["iPhone 13"] });
    const page = await ctx.newPage();
    await entrar(page, ESTOQUE, SENHA);
    await page.getByText("Unidades em estoque").locator("visible=true").waitFor();
    assert.equal(await page.getByText("Valor em estoque").count(), 0);
    assert.equal(await page.getByText(/R\$/).count(), 0);
    ok("estoque: início sem nenhum valor em R$");
    await print(page, "06-inicio-estoque");
    await page.goto(`${URL_BASE}/estoque?q=jdta`);
    await page.getByText("JDTA DN 50", { exact: true }).locator("visible=true").waitFor();
    assert.equal(await page.getByText(/R\$|sem valor/).count(), 0);
    ok("estoque: lista sem custo");
    await page.getByText("JDTA DN 50", { exact: true }).locator("visible=true").click();
    await page.getByText("Saldo por marca").locator("visible=true").waitFor();
    assert.equal(await page.getByText("Valor unitário").count(), 0);
    ok("estoque: ficha sem custo");
    await page.goto(`${URL_BASE}/mais/pendencias?filtro=SEM_VALOR`);
    await page.getByText("Em revisão", { exact: true }).locator("visible=true").first().waitFor();
    assert.equal(await page.getByRole("link", { name: "Sem valor" }).count(), 0);
    ok("estoque: pendências sem a aba Sem valor");

    // Computador: barra lateral.
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${URL_BASE}/`);
    await page.getByText("Unidades em estoque").locator("visible=true").waitFor();
    await print(page, "07-computador");
    await page.goto(`${URL_BASE}/mais`);
    await page.getByRole("button", { name: "Sair" }).click();
    await page.waitForURL(/\/entrar/);
    ok("sair volta para Entrar");
    await ctx.close();
  }

  await navegador.close();
  console.log(`\n${resultados.length} verificações OK`);
}

main().catch((e) => {
  console.error("FALHOU:", e.message);
  process.exit(1);
});
