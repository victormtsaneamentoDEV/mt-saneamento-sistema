// Estoque filtrado por marca: saldo da marca, atalhos Entrada/Saída (estoque) e Custo (vendas).
// Uso: E2E_SENHA=... E2E_VENDAS=... E2E_ESTOQUE=... node e2e/estoque-marca.cjs  (servidor em :3000)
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
    // Estoque (Leandro): escolhe ANGOLINI no seletor e lança entrada já com ANGOLINI marcada ("SEM MARCA" foi desativada)
    // (sem o filtro, a entrada sugeriria PAM).
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await entrar(page, process.env.E2E_ESTOQUE);
    await page.goto(`${URL_BASE}/estoque`);
    await page.waitForLoadState("networkidle"); // o seletor só reage depois que a página "acorda" (hidratação)
    // Marcas e categorias são caixas de seleção (várias marcáveis).
    await page.getByRole("button", { name: /^Marca:/ }).click();
    await page.getByRole("listbox", { name: "Marca" }).getByLabel("ANGOLINI").check();
    await page.waitForURL(/marca=2/);
    await page.keyboard.press("Escape");
    const tabela = page.locator("table");
    await tabela.getByRole("columnheader", { name: "Saldo ANGOLINI" }).waitFor();
    confere(true, "coluna Saldo ANGOLINI");
    confere((await tabela.locator("tbody tr").count()) > 0, "tem produtos ANGOLINI");
    confere((await tabela.getByRole("link", { name: "Custo" }).count()) === 0, "estoque não vê Custo");
    await tabela.getByRole("link", { name: "Entrada" }).first().click();
    await page.waitForURL(/\/estoque\/lancar\?.*tipo=ENTRADA.*marca=2/);
    const sm = page.getByRole("button", { name: /^ANGOLINI/ });
    await sm.waitFor();
    confere((await sm.getAttribute("aria-pressed")) === "true", "lançamento abre com ANGOLINI marcada");
    await page.screenshot({ path: process.env.E2E_PRINT ?? "/dev/null" }).catch(() => {});

    // Várias categorias ao mesmo tempo: a soma das duas listas.
    await page.goto(`${URL_BASE}/estoque`);
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: /^Categoria:/ }).click();
    const lista = page.getByRole("listbox", { name: "Categoria" });
    await lista.getByLabel("TOCO", { exact: true }).check();
    await page.waitForURL(/cat=\d+$/);
    await lista.getByLabel("TAMPÃO", { exact: true }).check();
    await page.waitForURL(/cat=\d+%2C\d+|cat=\d+,\d+/);
    if (process.env.E2E_PRINT2) await page.screenshot({ path: process.env.E2E_PRINT2 });
    await page.keyboard.press("Escape");
    confere(/TAMPÃO, TOCO|TOCO, TAMPÃO/.test((await page.getByRole("button", { name: /^Categoria:/ }).textContent()) ?? ""), "mostra as 2 categorias marcadas");
    await page.locator("table tbody tr", { hasText: "TAMPÃO KORU" }).first().waitFor();
    const descricoes = await page.locator("table tbody tr").allTextContents();
    confere(descricoes.some((d) => /TAMPÃO KORU/.test(d)) && descricoes.some((d) => /TOCO/.test(d)), "lista tem toco e tampão juntos");
    confere(descricoes.every((d) => /TAMPÃO|TOCO/.test(d)), "só toco e tampão");
    await ctx.close();

    // Vendas: vê Custo e vai para o valor do produto.
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const p2 = await ctx2.newPage();
    await entrar(p2, process.env.E2E_VENDAS);
    await p2.goto(`${URL_BASE}/estoque?marca=1`);
    const custo = p2.getByRole("link", { name: "Custo" }).first();
    await custo.waitFor();
    confere((await p2.getByRole("link", { name: "Entrada" }).count()) === 0, "vendas não lança");
    await custo.click();
    await p2.waitForURL(/\/ajustar#valor$/);
    await p2.getByRole("heading", { name: "Valor (custo com IPI)" }).waitFor();
    confere(true, "Custo abre o valor do produto");
    // Marca sem movimento: mensagem clara.
    await p2.goto(`${URL_BASE}/estoque?marca=3`);
    await p2.getByText("Nenhum produto com entrada ou saída na marca FANUEL ainda.").waitFor();
    confere(true, "mensagem marca sem movimento");
    await ctx2.close();
    console.log(`estoque-marca: ${ok} verificações ok`);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
