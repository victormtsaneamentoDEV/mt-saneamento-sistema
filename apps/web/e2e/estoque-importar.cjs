/**
 * Importar planilha do estoque (usuário Estoque): modelo para baixar, conferência, linhas recusadas,
 * custo ignorado (Estoque não grava custo), gravar (ajuste até bater), mesma planilha não entra 2×,
 * nova contagem menor gera ajuste de saída.
 * Precisa do produto ZZ-TESTE-E2E-1 (UN) sem movimentos. Servidor em :3000.
 * Uso: E2E_SENHA=... E2E_ESTOQUE=... node e2e/estoque-importar.cjs
 */
const { chromium } = require("playwright");
const ExcelJS = require("exceljs");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const URL_BASE = process.env.E2E_URL ?? "http://localhost:3000";
const SENHA = process.env.E2E_SENHA;
let n = 0;
const ok = (m) => { n++; console.log("ok", m); };

async function planilha(nome, linhas) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Contagem Leandro");
  ws.addRow(["CONTAGEM DO ESTOQUE"]);
  ws.addRow([]);
  ws.addRow(["Código", "Descrição", "Marca", "Qtd", "Custo"]);
  for (const l of linhas) ws.addRow(l);
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "e2e-plan-")), nome);
  await wb.xlsx.writeFile(f);
  return f;
}

async function saldoZZ(page) {
  await page.goto(`${URL_BASE}/estoque?q=ZZ-TESTE-E2E-1`);
  const t = await page.locator("table tbody tr").first().locator("td").nth(3).innerText();
  return Number(t.replace(/\D+$/, "").replace(/\./g, "").replace(",", ".").trim().split(/\s/)[0]);
}

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  try {
    await page.goto(`${URL_BASE}/entrar`);
    await page.getByLabel("E-mail").fill(process.env.E2E_ESTOQUE);
    await page.getByLabel("Senha").fill(SENHA);
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL(`${URL_BASE}/`);

    await page.goto(`${URL_BASE}/estoque`);
    await page.getByRole("link", { name: "Importar planilha" }).click();
    await page.waitForURL(/\/estoque\/importar$/);
    const modelo = await page.request.get(`${URL_BASE}/estoque/importar/modelo`);
    assert.equal(modelo.status(), 200);
    assert.match(modelo.headers()["content-type"], /spreadsheetml/);
    const wbM = new ExcelJS.Workbook();
    await wbM.xlsx.load(await modelo.body());
    const cab = wbM.worksheets[0].getRow(1).values.slice(1);
    assert.deepEqual(cab, ["CÓDIGO", "DESCRIÇÃO", "CATEGORIA", "UNIDADE", "MARCA", "SALDO NO SISTEMA", "QUANTIDADE CONTADA"]);
    ok("modelo baixa (sem coluna de custo para o Estoque)");

    // 1ª contagem: ZZ = 7 (custo deve ser ignorado), um código que não existe e uma quantidade quebrada em UN.
    const f1 = await planilha("contagem-1.xlsx", [
      ["ZZ-TESTE-E2E-1", "ZZ PRODUTO DE TESTE E2E", "", 7, "R$ 99,90"],
      ["ZZ-NAO-EXISTE-9", "PRODUTO QUE NAO EXISTE", "SEM MARCA", 3, ""],
      ["", "ZZ PRODUTO DE TESTE E2E", "PAM", "2,5", ""],
    ]);
    await page.locator('input[name="arquivo"]').setInputFiles(f1);
    await page.getByRole("button", { name: "Conferir a planilha" }).click();
    await page.getByText("contagem-1.xlsx").waitFor();
    await page.getByText(/2 linhas não entram/).waitFor();
    await page.getByText(/Produto não cadastrado \(ZZ-NAO-EXISTE-9\)/).waitFor();
    await page.getByText(/não aceitam quantidade fracionada/).waitFor();
    await page.getByText(/A coluna de custo foi ignorada em 1 linha/).waitFor();
    const linha = page.locator("table tbody tr", { hasText: "ZZ PRODUTO DE TESTE E2E" });
    assert.match(await linha.innerText(), /SEM MARCA[\s\S]*0[\s\S]*7[\s\S]*\+7/);
    ok("conferência: +7 em SEM MARCA, 2 linhas recusadas com motivo, custo ignorado");

    await page.getByRole("button", { name: "Gravar no estoque" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Gravar" }).click();
    await page.getByText("Planilha gravada").waitFor();
    await page.getByText(/1 ajuste de entrada/).waitFor();
    assert.equal(await saldoZZ(page), 7);
    ok("gravou: saldo do ZZ = 7");

    // Mesma planilha de novo: recusada no gravar.
    await page.goto(`${URL_BASE}/estoque/importar`);
    await page.getByText("contagem-1.xlsx").waitFor(); // histórico
    await page.locator('input[name="arquivo"]').setInputFiles(f1);
    await page.getByRole("button", { name: "Conferir a planilha" }).click();
    const linha2 = page.locator("table tbody tr", { hasText: "ZZ PRODUTO DE TESTE E2E" });
    await page.getByLabel("Mostrar só o que muda").uncheck();
    assert.match(await linha2.innerText(), /\bok\b/);
    await page.getByRole("button", { name: "Gravar no estoque" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Gravar" }).click();
    await page.getByText(/já foi importada antes/).waitFor();
    ok("mesma planilha não entra duas vezes (e já mostra 'ok' na conferência)");

    // Nova contagem: 4 → ajuste de saída de 3.
    const f2 = await planilha("contagem-2.xlsx", [["ZZ-TESTE-E2E-1", "", "SEM MARCA", 4, ""]]);
    await page.locator('input[name="arquivo"]').setInputFiles(f2);
    await page.getByRole("button", { name: "Ler de novo" }).click();
    // Espera a conferência nova (o nome do arquivo aparece antes, no campo de upload).
    await page.locator("table tbody td", { hasText: /^(−|-)3$/ }).waitFor();
    assert.match(await page.locator("table tbody tr", { hasText: "ZZ PRODUTO DE TESTE E2E" }).innerText(), /SEM MARCA\s+7\s+4\s+(−|-)3/);
    await page.getByRole("button", { name: "Gravar no estoque" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Gravar" }).click();
    await page.getByText(/1 ajuste de saída/).waitFor();
    assert.equal(await saldoZZ(page), 4);
    ok("contagem menor: ajuste de saída, saldo = 4");

    // O histórico do produto mostra o motivo.
    await page.goto(`${URL_BASE}/estoque/ZZ-TESTE-E2E-1`);
    await page.getByText(/Planilha do estoque: contagem-2\.xlsx/).first().waitFor();
    ok("ajuste aparece no histórico com o motivo");
    console.log(`estoque-importar: ${n} verificações ok`);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
