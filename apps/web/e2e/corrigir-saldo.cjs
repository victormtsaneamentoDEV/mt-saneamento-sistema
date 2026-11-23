// Ajuste → Corrigir saldo por marca: põe saldo numa marca nova, corrige para menos e confere o histórico (ajustes com o
// motivo). Produto de teste ZZ-TESTE-E2E-1 (a bateria cria e apaga). Uso: E2E_SENHA=... E2E_ESTOQUE=... node e2e/corrigir-saldo.cjs
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const URL_BASE = process.env.E2E_URL ?? "http://localhost:3000";
let n = 0;
const ok = (m) => { n++; console.log("ok", m); };

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  try {
    await page.goto(`${URL_BASE}/entrar`);
    await page.getByLabel("E-mail").fill(process.env.E2E_ESTOQUE);
    await page.getByLabel("Senha").fill(process.env.E2E_SENHA);
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL(`${URL_BASE}/`);

    await page.goto(`${URL_BASE}/estoque/ZZ-TESTE-E2E-1/ajustar`);
    await page.getByRole("heading", { name: "Corrigir saldo por marca" }).waitFor();
    const sel = page.getByLabel("Pôr saldo em outra marca");
    const marca = (await sel.locator("option").nth(1).innerText()).trim();
    await sel.selectOption({ label: marca });
    await page.getByRole("button", { name: "Incluir" }).click();
    await page.getByLabel(`Saldo certo de ${marca}`).fill("5");
    await page.getByText("+5").waitFor();
    await page.getByLabel("Motivo (obrigatório)").fill("teste e2e recontagem");
    await page.getByRole("button", { name: /Corrigir saldo \(1 marca\)/ }).click();
    await page.getByText(/Saldo corrigido \(1 ajuste lançado\)/).first().waitFor();
    await page.getByText(/Saldo 5 UN/).waitFor();
    ok(`saldo novo na marca ${marca}: 5`);

    await page.getByLabel(`Saldo certo de ${marca}`).fill("2");
    await page.getByText("-3").waitFor();
    await page.getByLabel("Motivo (obrigatório)").fill("teste e2e recontagem 2");
    await page.getByRole("button", { name: /Corrigir saldo \(1 marca\)/ }).click();
    await page.getByText(/Saldo 2 UN/).waitFor();
    ok("corrigido para menos: 2 (ajuste −3)");

    await page.goto(`${URL_BASE}/estoque/ZZ-TESTE-E2E-1`);
    await page.getByText(/Correção de saldo: teste e2e recontagem 2/).first().waitFor();
    assert.ok(await page.getByText(/Correção de saldo: teste e2e recontagem$/).count() >= 1);
    ok("histórico do produto mostra os 2 ajustes com o motivo");
    console.log(`corrigir-saldo: ${n} verificações ok`);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
