/* eslint-disable @typescript-eslint/no-require-imports -- script Node (CommonJS) que usa o Playwright já instalado na máquina */
/**
 * Fase 5 (painel e relatórios) no navegador, contra o Supabase real — só leitura.
 * Confere que o valor do painel = total do relatório de estoque (PDF e Excel) e as permissões por papel.
 *   E2E_URL=... E2E_SENHA=... E2E_VENDAS=... E2E_ESTOQUE=... node e2e/fase5-painel.cjs [pasta-prints]
 */
const { chromium, devices } = require("playwright");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { writeFileSync, mkdtempSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const ExcelJS = require("exceljs");

const URL_BASE = process.env.E2E_URL ?? "http://localhost:3000";
const { E2E_SENHA: SENHA, E2E_VENDAS: VENDAS, E2E_ESTOQUE: ESTOQUE } = process.env;
const PRINTS = process.argv[2];
const print = async (page, nome) => PRINTS && page.screenshot({ path: `${PRINTS}/${nome}.png`, fullPage: true });
const TIPOS = ["resumo", "estoque_dn", "estoque", "compra", "encomendar", "movimentacoes", "inventario", "vendas", "receber"];

async function entrar(page, email) {
  await page.goto(`${URL_BASE}/entrar`);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(`${URL_BASE}/`);
}

const reais = (txt) => Number(txt.replace(/[^\d,]/g, "").replace(",", "."));

async function lerExcel(buf) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  const linhas = [];
  wb.worksheets[0].eachRow((r) => linhas.push(r.values.slice(1)));
  return linhas;
}

function textoPdf(buf) {
  const d = mkdtempSync(join(tmpdir(), "e2e-rel-"));
  writeFileSync(join(d, "r.pdf"), buf);
  return execFileSync("pdftotext", ["-layout", join(d, "r.pdf"), "-"]).toString();
}

async function main() {
  const navegador = await chromium.launch();
  let n = 0;
  const ok = (m) => (n++, console.log(`ok - ${m}`));

  // ---------------- Vendas (vê custo, vendas e a receber)
  {
    const ctx = await navegador.newContext({ ...devices["iPhone 13"] });
    const page = await ctx.newPage();
    await entrar(page, VENDAS);
    await page.getByRole("heading", { name: "Resumo do mês" }).waitFor();
    await page.getByText(/Vendido em /).waitFor();
    await page.getByText("Vendas dos últimos 12 meses").waitFor();
    await page.getByText("Taxa de aprovação (90 dias)").waitFor();
    await page.getByText("A receber", { exact: true }).waitFor();
    await print(page, "01-painel-vendas");
    const valorPainel = reais(await page.getByText("Valor em estoque (custo com IPI)").locator("xpath=following-sibling::p[1]").innerText());
    assert.ok(valorPainel > 0);
    ok(`painel de vendas: vendido no mês, gráfico de 12 meses, orçamentos e a receber (estoque ${valorPainel})`);

    await page.getByRole("link", { name: "Mês anterior" }).click();
    await page.waitForURL(/\?mes=\d{4}-\d{2}/);
    await page.getByText(/Vendido em /).waitFor();
    ok("troca o mês do painel");

    // Relatório de estoque: total do Excel e do PDF = valor do painel.
    const xlsx = await page.request.get(`${URL_BASE}/mais/relatorios/estoque?formato=xlsx`);
    assert.equal(xlsx.status(), 200);
    const linhas = await lerExcel(await xlsx.body());
    const cab = linhas.find((l) => l[0] === "Código");
    const total = linhas.find((l) => l[0] === "TOTAL GERAL");
    const totalExcel = total[cab.indexOf("Valor total")];
    assert.equal(Math.round(totalExcel * 100), Math.round(valorPainel * 100));
    ok(`total do Excel de estoque = painel (R$ ${totalExcel})`);
    const pdf = await page.request.get(`${URL_BASE}/mais/relatorios/estoque?formato=pdf`);
    assert.equal(pdf.headers()["content-type"], "application/pdf");
    const txt = textoPdf(await pdf.body());
    const linhaTotal = txt.split("\n").find((l) => l.includes("TOTAL GERAL"));
    assert.ok(linhaTotal.includes(new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2 }).format(valorPainel)), linhaTotal);
    assert.match(txt, /Subtotal /);
    ok("total do PDF de estoque = painel, com subtotais por categoria");

    // Por categoria e DN: total = painel; cada categoria dividida por DN.
    const dn = await lerExcel(await (await page.request.get(`${URL_BASE}/mais/relatorios/estoque_dn?formato=xlsx`)).body());
    const cabDn = dn.find((l) => l[0] === "DN");
    const totDn = dn.find((l) => l[0] === "TOTAL GERAL");
    assert.equal(Math.round(totDn[cabDn.indexOf("Valor (custo c/ IPI)")] * 100), Math.round(valorPainel * 100));
    assert.ok(dn.some((l) => /^DN \d+$/.test(String(l[0]))), "linhas por DN");
    assert.ok(dn.some((l) => /^Subtotal /.test(String(l[0]))), "subtotal por categoria");
    ok("relatório por categoria e DN: total = painel, linhas por DN e subtotal por categoria");

    for (const tipo of TIPOS) {
      for (const formato of ["pdf", "xlsx"]) {
        const r = await page.request.get(`${URL_BASE}/mais/relatorios/${tipo}?formato=${formato}${tipo === "inventario" ? "&inventario=1" : ""}`);
        if (tipo === "inventario" && r.status() === 404) continue; // pode não existir inventário nº 1
        assert.equal(r.status(), 200, `${tipo}.${formato}: ${r.status()} ${await r.text().catch(() => "")}`);
      }
    }
    ok("todos os relatórios saem em PDF e Excel para vendas");

    const comp = await lerExcel(await (await page.request.get(`${URL_BASE}/mais/relatorios/compra?formato=xlsx`)).body());
    const cabC = comp.find((l) => l[0] === "Código");
    for (const l of comp.filter((x) => typeof x[cabC.indexOf("Mínimo")] === "number")) {
      assert.ok(l[cabC.indexOf("Disponível")] <= l[cabC.indexOf("Mínimo")], `compra sugerida com item acima do mínimo: ${l[0]}`);
      assert.equal(l[cabC.indexOf("Comprar")], 2 * l[cabC.indexOf("Mínimo")] - l[cabC.indexOf("Disponível")]);
    }
    ok("compra sugerida só traz itens no mínimo ou abaixo e sugere até o dobro do mínimo");

    await page.goto(`${URL_BASE}/mais/relatorios`);
    await page.getByRole("heading", { name: "Vendas por vendedor" }).waitFor();
    await print(page, "02-relatorios");
    ok("tela de relatórios lista os relatórios");
    await ctx.close();
  }

  // ---------------- Estoque (Leandro): sem valores em R$, sem vendas e sem a receber
  {
    const ctx = await navegador.newContext({ ...devices["iPhone 13"] });
    const page = await ctx.newPage();
    await entrar(page, ESTOQUE);
    await page.getByText("Unidades em estoque").waitFor();
    assert.equal(await page.getByText("Valor em estoque").count(), 0);
    assert.equal(await page.getByText(/Vendido em /).count(), 0);
    assert.equal(await page.getByText("A receber", { exact: true }).count(), 0);
    assert.equal(await page.getByText("Taxa de aprovação (90 dias)").count(), 0);
    await page.getByText("Unidades por categoria").waitFor();
    await print(page, "03-painel-estoque");
    ok("painel do estoque: só unidades, sem R$, vendas, orçamentos ou a receber");

    await page.goto(`${URL_BASE}/mais/relatorios`);
    await page.getByRole("heading", { name: "Compra sugerida" }).waitFor();
    assert.equal(await page.getByRole("heading", { name: "Vendas por vendedor" }).count(), 0);
    assert.equal(await page.getByRole("heading", { name: "Contas a receber" }).count(), 0);
    assert.equal((await page.request.get(`${URL_BASE}/mais/relatorios/vendas?formato=xlsx`)).status(), 403);
    assert.equal((await page.request.get(`${URL_BASE}/mais/relatorios/receber?formato=pdf`)).status(), 403);
    ok("estoque não vê nem baixa vendas e contas a receber");

    const linhas = await lerExcel(await (await page.request.get(`${URL_BASE}/mais/relatorios/estoque?formato=xlsx`)).body());
    const cab = linhas.find((l) => l[0] === "Código");
    assert.ok(!cab.includes("Valor total") && !cab.includes("Custo unit."));
    ok("relatório de estoque do Leandro sai sem custo e sem valor");
    await ctx.close();
  }

  // Sem login
  {
    const ctx = await navegador.newContext();
    const r = await ctx.request.get(`${URL_BASE}/mais/relatorios/estoque?formato=xlsx`, { maxRedirects: 0 });
    assert.ok([302, 303, 307, 403].includes(r.status()), `sem login: ${r.status()}`);
    ok("sem login não baixa relatório");
    await ctx.close();
  }

  await navegador.close();
  console.log(`\n${n} verificações ok`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
