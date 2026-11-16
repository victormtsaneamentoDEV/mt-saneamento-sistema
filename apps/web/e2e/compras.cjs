// Compras (reposição do estoque): registra o pedido ao fornecedor (fica "a caminho"), recebe parte e depois o resto,
// lançando a ENTRADA no estoque com a NF. Usa o produto de teste ZZ-TESTE-E2E-1 (criado e apagado pela bateria).
// Uso: E2E_SENHA=... E2E_ESTOQUE=... node e2e/compras.cjs  (servidor em :3000)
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

    // Atalho "Compras" no estoque e nova compra.
    await page.goto(`${URL_BASE}/estoque`);
    await page.getByRole("link", { name: "Compras" }).click();
    await page.getByRole("heading", { name: "Compras" }).waitFor();
    await page.getByRole("link", { name: /Nova compra/ }).click();
    await page.waitForLoadState("networkidle");
    await page.getByLabel("Fornecedor", { exact: true }).fill("ZZ FORNECEDOR E2E");
    await page.getByPlaceholder("Adicionar produto (código, descrição, DN)").fill("ZZ TESTE");
    await page.getByRole("button", { name: /ZZ PRODUTO DE TESTE E2E/ }).click();
    await page.getByLabel("Quantidade").fill("10");
    await page.getByRole("button", { name: "Registrar compra (1 item)" }).click();
    await page.waitForURL(/\/estoque\/compras\/\d+$/);
    const url = page.url();
    await page.getByText("A caminho", { exact: true }).waitFor();
    assert.ok(await page.getByText("0 / 10 UN").isVisible());
    ok("compra registrada: a caminho, 0 de 10 recebido (nada entrou no estoque)");

    // Ficha do produto mostra o que está a caminho.
    await page.goto(`${URL_BASE}/estoque/ZZ-TESTE-E2E-1`);
    await page.getByText(/10 UN\s*a caminho/).waitFor();
    const saldoAntes = await page.locator("p.num.text-3xl").innerText();
    ok(`ficha do produto: 10 UN a caminho (saldo ${saldoAntes})`);

    // Chegou parte: 4 de 10.
    await page.goto(url);
    await page.waitForLoadState("networkidle");
    await page.getByLabel(/Quantidade que chegou de ZZ PRODUTO/).fill("4");
    await page.getByLabel("Nota fiscal (obrigatório)").fill("NF E2E 1");
    await page.getByRole("button", { name: "Lançar entrada (1 item)" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Lançar entrada" }).click();
    await page.getByText(/Entrada lançada no estoque: 1 item \(NF NF E2E 1\)/).waitFor();
    await page.getByText("Chegou parte", { exact: true }).waitFor();
    await page.getByText("4 / 10 UN").waitFor();
    ok("chegou parte: entrada de 4 com NF, compra 'Chegou parte', falta 6");

    // Chegou o resto (já vem preenchido com 6).
    await page.getByLabel("Nota fiscal (obrigatório)").fill("NF E2E 2");
    await page.getByRole("button", { name: "Lançar entrada (1 item)" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Lançar entrada" }).click();
    await page.getByText("Recebida", { exact: true }).waitFor();
    await page.getByText("chegou tudo").waitFor();
    assert.equal(await page.getByRole("button", { name: /Lançar entrada/ }).count(), 0, "compra recebida não recebe de novo");
    ok("chegou o resto: compra 'Recebida', sem botão de receber");

    // Saldo do produto subiu 10 e não há mais nada a caminho.
    await page.goto(`${URL_BASE}/estoque/ZZ-TESTE-E2E-1`);
    const saldoDepois = await page.locator("p.num.text-3xl").innerText();
    const num = (t) => Number(t.replace(/\./g, "").replace(",", "."));
    assert.equal(num(saldoDepois) - num(saldoAntes), 10, `saldo ${saldoAntes} → ${saldoDepois}`);
    assert.equal(await page.getByText(/a caminho/).count(), 0);
    ok(`estoque: saldo ${saldoAntes} → ${saldoDepois} (+10), nada mais a caminho`);
    console.log(`compras: ${n} verificações ok`);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
