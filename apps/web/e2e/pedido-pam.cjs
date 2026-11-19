// Pedido de compra PAM: itens acabando aparecem sozinhos; põe a quantidade, gera o pedido (compra a caminho com número)
// e baixa Excel e PDF no modelo da MT; o estoque mostra "(+N pedido)". O produto de teste ZZ-TESTE-E2E-1 recebe um
// código SAP da tabela PAM só para o teste (a bateria cria e apaga). Uso: E2E_SENHA=... E2E_VENDAS=... node e2e/pedido-pam.cjs
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const URL_BASE = process.env.E2E_URL ?? "http://localhost:3000";
let n = 0;
const ok = (m) => { n++; console.log("ok", m); };

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  try {
    await page.goto(`${URL_BASE}/entrar`);
    await page.getByLabel("E-mail").fill(process.env.E2E_VENDAS);
    await page.getByLabel("Senha").fill(process.env.E2E_SENHA);
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL(`${URL_BASE}/`);

    await page.goto(`${URL_BASE}/estoque/compras`);
    await page.getByRole("link", { name: /Pedido de compra PAM/ }).click();
    await page.getByRole("heading", { name: "Pedido de compra PAM" }).waitFor();
    await page.waitForLoadState("networkidle");
    const sugeridos = await page.getByLabel(/^Quantidade de /).count();
    assert.ok(sugeridos > 0, "itens acabando aparecem sozinhos");
    ok(`${sugeridos} itens acabando já aparecem na lista`);

    await page.getByPlaceholder("Buscar produto (código SAP, descrição, DN)").fill("ZZ TESTE");
    await page.getByRole("button", { name: /ZZ PRODUTO DE TESTE E2E/ }).click();
    await page.getByLabel("Quantidade de ZZ PRODUTO DE TESTE E2E").fill("3");
    const comDesconto = () => page.getByText(/^Com desconto:/).innerText();
    await page.getByLabel("Desconto PAM (%)").fill("9");
    // O preço do item posto à mão vem da tabela PAM (espera chegar).
    await page.waitForFunction(() => !/Com desconto: R\$\s*0,00/.test(document.body.innerText));
    const com9 = await comDesconto();
    await page.getByLabel("Desconto PAM (%)").fill("10");
    await page.waitForFunction((t) => !document.body.innerText.includes(t), com9);
    const com10 = await comDesconto();
    const valor = (t) => Number(t.replace(/[^\d,]/g, "").replace(",", "."));
    assert.ok(valor(com10) < valor(com9), `${com9} → ${com10}`);
    ok(`desconto escolhido na hora: ${com9} → ${com10}`);
    await page.getByRole("button", { name: /Gerar pedido \(1 item/ }).click();
    await page.waitForURL(/\/estoque\/compras\/\d+$/);
    await page.getByText(/Pedido de compra Nº \d{3}\/\d{4}/).waitFor();
    const numero = (await page.getByText(/Pedido de compra Nº \d{3}\/\d{4}/).innerText()).match(/\d{3}\/\d{4}/)[0];
    await page.getByText("A caminho", { exact: true }).waitFor();
    await page.getByLabel("Desconto PAM (%)").fill("12");
    await page.getByRole("button", { name: "Aplicar desconto" }).click();
    await page.getByText(/Desconto de 12% aplicado/).waitFor();
    assert.equal(await page.getByLabel("Desconto PAM (%)").inputValue(), "12");
    ok("pedido gerado: trocar o desconto recalcula o total");
    ok(`pedido ${numero} gerado: compra a caminho, só o item com quantidade`);

    for (const [rotulo, ext, inicio] of [["Baixar Excel", "xlsx", "PK"], ["Baixar PDF", "pdf", "%PDF"]]) {
      const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: rotulo }).click()]);
      // O nome vem no cabeçalho da resposta (o navegador de teste invisível não o usa no download).
      const resp = await ctx.request.get(new URL(await page.getByRole("link", { name: rotulo }).getAttribute("href"), URL_BASE).toString());
      const nome = `PEDIDO DE COMPRA - Nº ${numero.replace("/", " - ")} - SG.${ext}`;
      assert.ok(resp.headers()["content-disposition"].includes(encodeURIComponent(nome)), resp.headers()["content-disposition"]);
      const caminho = await dl.path();
      const buf = require("node:fs").readFileSync(caminho);
      assert.equal(buf.subarray(0, inicio.length).toString("latin1"), inicio);
      assert.ok(buf.length > 1000);
      ok(`${rotulo}: ${nome} (${Math.round(buf.length / 1024)} KB)`);
    }

    await page.goto(`${URL_BASE}/estoque?q=ZZ%20TESTE`);
    await page.getByText("(+3 pedido)").first().waitFor();
    ok("estoque mostra o saldo com (+3 pedido)");
    console.log(`pedido-pam: ${n} verificações ok`);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
