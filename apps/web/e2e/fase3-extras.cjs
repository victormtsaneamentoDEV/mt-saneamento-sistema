/* eslint-disable @typescript-eslint/no-require-imports -- script Node (CommonJS) que usa o Playwright já instalado na máquina */
/**
 * Fase 3 (final): tubo fabricado, importar lista de itens, entrega IMEDIATO, OBRA no PDF e apagar orçamento.
 *   E2E_SENHA=... E2E_VENDAS=... E2E_LISTA=lista-itens.xlsx node e2e/fase3-extras.cjs [pasta-prints]
 */
const { chromium, devices } = require("playwright");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { writeFileSync, mkdtempSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");

const URL_BASE = process.env.E2E_URL ?? "http://localhost:3000";
const { E2E_SENHA: SENHA, E2E_VENDAS: VENDAS, E2E_LISTA: LISTA } = process.env;
const PRINTS = process.argv[2];
const print = async (page, nome) => PRINTS && page.screenshot({ path: `${PRINTS}/${nome}.png`, fullPage: true });


// Desde 13/11/2026 o orçamento novo soma impostos, frete e despesas no preço (por dentro).
// Este teste confere a regra do multiplicador, então desliga essa chave logo depois de criar o orçamento.
async function semEncargos(page) {
  await page.getByLabel("Somar impostos, frete, despesas e lucro de 10% nos preços").uncheck();
  await page.getByRole("button", { name: "Salvar cliente e condições" }).click();
  await page.getByText("Salvo. O que faltava").waitFor();
}

async function main() {
  const navegador = await chromium.launch();
  let n = 0;
  const ok = (m) => (n++, console.log(`ok - ${m}`));
  const ctx = await navegador.newContext({ ...devices["iPhone 13"] });
  const page = await ctx.newPage();

  await page.goto(`${URL_BASE}/entrar`);
  await page.getByLabel("E-mail").fill(VENDAS);
  await page.getByLabel("Senha").fill(SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(`${URL_BASE}/`);

  await page.goto(`${URL_BASE}/orcamentos/novo`);
  await page.getByRole("button", { name: /Começar sem cliente/ }).click();
  await page.waitForURL(/\/orcamentos\/\d+$/);
  const id = page.url().split("/").pop();
  ok("orçamento sem cliente criado");
  await semEncargos(page);

  // Tubo fabricado: DN80 flange-ponta PN10, 350 mm → custo 328,24 (igual à planilha) → R$ 526,00.
  await page.getByRole("button", { name: "Tubo fabricado" }).click();
  await page.getByLabel("DN").selectOption("80");
  await page.getByLabel("Extremidades").selectOption("FLANGE_PONTA");
  await page.getByLabel("Comprimento (mm)").fill("350");
  await page.getByText("TUBO TFP.10/16 80 350").waitFor();
  await page.getByText(/Custo R\$ 328,24 → preço R\$ 460,00/).waitFor();
  await print(page, "f3-20-tubo");
  ok("prévia do tubo fabricado: TFP DN80 350 mm, custo R$ 328,24 (igual à planilha) → R$ 460,00 (tubo fabricado × 1,4)");
  await page.getByLabel("Quantidade de peças").fill("2");
  await page.getByRole("button", { name: "Adicionar", exact: true }).click();
  await page.getByText("TUBO TFP.10/16 80 350 adicionado.").waitFor();
  await page.getByText(/2 UN × R\$ 460,00/).waitFor();
  ok("tubo fabricado entra no orçamento (material FF, tubo fabricado)");

  // Acima de DN 700 = Angolini por metro (12/11/2026): DN 900 FF 1,00 m → 28.654,33 + IPI 3,25% = custo 29.585,59 × 1,6 = R$ 47.337 (coluna I, Victor 10/12/2026).
  await page.getByLabel("DN").selectOption("900");
  assert.equal(await page.getByLabel("Extremidades").locator("option").count(), 2, "Angolini: só flange-flange e flange-ponta");
  assert.ok(await page.getByRole("checkbox", { name: /Aba de vedação/ }).isDisabled(), "Angolini: aba sem custo na planilha");
  await page.getByLabel("Extremidades").selectOption("FLANGE_FLANGE");
  await page.getByLabel("Comprimento (mm)").fill("1000");
  await page.getByText("TUBO FD K9 FF PN10 DN 900 L=1,00 M").waitFor();
  await page.getByText(/Custo R\$ 29\.585,59 → preço R\$ 47\.337,00/).waitFor();
  await page.getByLabel("Quantidade de peças").fill("1");
  await page.getByRole("button", { name: "Adicionar", exact: true }).click();
  await page.getByText("TUBO FD K9 FF PN10 DN 900 L=1,00 M adicionado.").waitFor();
  await page.getByText(/1 UN × R\$ 47\.337,00 · s\/IPI R\$ 45\.846,97 · IPI R\$ 1\.490,03/).waitFor();
  ok("tubo Angolini DN 900 por metro: R$ 47.337 (c/ IPI 3,25%, × 1,6), só FF/FP e sem aba");

  // Importar planilha: 2 entram (1 pela tabela PAM), 1 recusada com motivo.
  await page.getByRole("button", { name: "Importar planilha" }).click();
  await page.locator('input[type="file"]').setInputFiles(LISTA);
  await page.getByRole("button", { name: "Importar itens" }).click();
  await page.getByText("2 itens entraram no orçamento, 1 com custo da tabela.").waitFor();
  await page.getByText(/sem custo na planilha e não achado nas tabelas vigentes/).waitFor();
  await page.getByText("TUBO TK9JGSAZ 100 6000").first().waitFor();
  await page.getByText(/9 UN × R\$ 57,00/).waitFor();
  await print(page, "f3-21-importar");
  ok("importar planilha: código da PAM vira item da tabela; custo da planilha vira avulso; sem custo é recusado");

  // Entrega IMEDIATO para todos + OBRA.
  await page.getByRole("button", { name: "Todos IMEDIATO" }).click();
  await page.getByText(/entrega imediato/).first().waitFor();
  await page.getByLabel("Razão social").fill("ZZ CLIENTE TESTE E2E");
  await page.getByLabel(/^Obra/).fill("ETA Teste — ID 999");
  await page.getByRole("button", { name: "Salvar cliente e condições" }).click();
  await page.getByText(/Salvo\./).waitFor();
  ok('entrega "IMEDIATO" para todos e campo OBRA');

  const r = await page.request.get(`${URL_BASE}/orcamentos/${id}/pdf`);
  assert.equal(r.status(), 200);
  const dir = mkdtempSync(join(tmpdir(), "e2e-"));
  writeFileSync(join(dir, "p.pdf"), await r.body());
  if (PRINTS) writeFileSync(`${PRINTS}/proposta-extras.pdf`, await r.body());
  const t = execFileSync("pdftotext", ["-layout", join(dir, "p.pdf"), "-"]).toString();
  for (const v of ["TUBO TFP.10/16 80 350", "IMEDIATO", "OBRA:", "ETA TESTE", "TELEFONE:", "CELULAR:", "TESTE VENDEDOR", "vendas3@mtsaneamento.com.br", "460,00", "FF"]) {
    assert.ok(t.includes(v), `PDF sem "${v}"`);
  }
  assert.match(execFileSync("pdfinfo", [join(dir, "p.pdf")]).toString(), /Pages:\s+1\n/, "a proposta tem que ter 1 página só");
  ok("PDF no modelo RIO+ (1 página): OBRA junto da entrega, TELEFONE/CELULAR, IMEDIATO, tubo fabricado e vendedor logado");

  // Apagar orçamento feito errado.
  await page.getByRole("button", { name: "Apagar orçamento feito errado" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Apagar orçamento" }).click();
  await page.waitForURL(/\/orcamentos\?apagado=1/);
  await page.getByText("Orçamento apagado.").waitFor();
  const r2 = await page.request.get(`${URL_BASE}/orcamentos/${id}`);
  assert.equal(r2.status(), 404);
  ok("apagar orçamento feito errado (some da lista; endereço dá 404)");

  await navegador.close();
  console.log(`\n${n} verificações OK`);
}

main().catch((e) => {
  console.error("FALHOU:", e.message.split("\n").slice(0, 4).join("\n"));
  process.exit(1);
});
