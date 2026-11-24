// Pedidos → aba "Orçamentos perdidos/cancelados": vendas vê os orçamentos PERDIDO/CANCELADO; estoque não vê a aba.
// Uso: E2E_SENHA=... E2E_VENDAS=... E2E_ESTOQUE=... node e2e/pedidos-perdidos.cjs  (servidor em :3000)
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const URL_BASE = process.env.E2E_URL ?? "http://localhost:3000";
const SENHA = process.env.E2E_SENHA;
let ok = 0;
const confere = (c, m) => { assert.ok(c, m); ok++; };

async function entrar(page, email) {
  await page.goto(`${URL_BASE}/entrar`);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(`${URL_BASE}/`);
}

(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await entrar(page, process.env.E2E_VENDAS);
    await page.goto(`${URL_BASE}/pedidos`);
    await page.getByRole("link", { name: "Orçamentos perdidos/cancelados" }).click();
    await page.waitForURL(/f=perdidos/);
    await page.getByText("Não viraram pedido").waitFor();
    const linhas = page.locator('a[href^="/orcamentos/"]');
    const n = await linhas.count();
    if (n) {
      confere(/Perdido|Cancelado/.test((await linhas.first().textContent()) ?? ""), "linha mostra Perdido/Cancelado");
      await linhas.first().click();
      await page.waitForURL(/\/orcamentos\/\d+/);
      confere(true, "abre o orçamento");
    } else {
      await page.getByText("Nenhum orçamento perdido ou cancelado.").waitFor();
      confere(true, "lista vazia com aviso");
    }
    if (process.env.E2E_PRINT) { await page.goto(`${URL_BASE}/pedidos?f=perdidos`); await page.screenshot({ path: process.env.E2E_PRINT }); }
    await ctx.close();

    const ctx2 = await browser.newContext();
    const p2 = await ctx2.newPage();
    await entrar(p2, process.env.E2E_ESTOQUE);
    await p2.goto(`${URL_BASE}/pedidos?f=perdidos`);
    await p2.getByRole("link", { name: "Em andamento" }).waitFor();
    confere((await p2.getByRole("link", { name: "Orçamentos perdidos/cancelados" }).count()) === 0, "estoque não vê a aba");
    await ctx2.close();
    console.log(`pedidos-perdidos: ${ok} verificações ok`);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
