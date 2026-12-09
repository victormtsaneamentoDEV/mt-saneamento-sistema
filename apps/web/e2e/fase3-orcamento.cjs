/* eslint-disable @typescript-eslint/no-require-imports -- script Node (CommonJS) que usa o Playwright já instalado na máquina */
/**
 * Fase 3 (orçamento) no navegador, contra o Supabase real. Cria um cliente de teste "ZZ CLIENTE TESTE E2E".
 *   E2E_SENHA=... E2E_VENDAS=... E2E_ESTOQUE=... node e2e/fase3-orcamento.cjs [pasta-prints]
 */
const { chromium, devices } = require("playwright");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { writeFileSync, mkdtempSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");

const URL_BASE = process.env.E2E_URL ?? "http://localhost:3000";
const { E2E_SENHA: SENHA, E2E_VENDAS: VENDAS, E2E_ESTOQUE: ESTOQUE } = process.env;
const PRINTS = process.argv[2];
const print = async (page, nome) => PRINTS && page.screenshot({ path: `${PRINTS}/${nome}.png`, fullPage: true });


// Desde 13/11/2026 o orçamento novo soma impostos, frete e despesas no preço (por dentro).
// Este teste confere a regra do multiplicador, então desliga essa chave logo depois de criar o orçamento.
async function semEncargos(page) {
  await page.getByLabel("Somar impostos, frete, despesas e lucro de 10% nos preços").uncheck();
  await page.getByRole("button", { name: "Salvar cliente e condições" }).click();
  await page.getByText("Salvo. O que faltava").waitFor();
}

async function entrar(page, email) {
  await page.goto(`${URL_BASE}/entrar`);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(`${URL_BASE}/`);
}

async function adicionar(page, busca, nomeItem, qtd, aplicacao) {
  await page.getByPlaceholder(/Buscar item/).fill(busca);
  await page.getByRole("button", { name: new RegExp(nomeItem) }).first().click();
  if (aplicacao) await page.getByLabel("Aplicação").selectOption(aplicacao);
  await page.getByLabel(/^Quantidade/).fill(qtd);
  await page.getByRole("button", { name: "Adicionar ao orçamento" }).click();
}

async function main() {
  const navegador = await chromium.launch();
  let n = 0;
  const ok = (m) => (n++, console.log(`ok - ${m}`));

  {
    const ctx = await navegador.newContext({ ...devices["iPhone 13"] });
    const page = await ctx.newPage();
    await entrar(page, VENDAS);

    // Dados do vendedor no PDF.
    await page.goto(`${URL_BASE}/mais/meus-dados`);
    await page.getByLabel("Nome na proposta").fill("Teste Vendedor");
    await page.getByLabel("Celular / WhatsApp").fill("(65) 98408-6505");
    await page.getByLabel("E-mail comercial").fill("vendas3@mtsaneamento.com.br");
    await page.getByRole("button", { name: "Salvar" }).click();
    await page.getByText(/Salvo\. As próximas propostas/).waitFor();
    ok("vendedor salva nome, celular, e-mail e modelo do PDF");

    // Novo orçamento com cliente novo.
    await page.goto(`${URL_BASE}/orcamentos`);
    await page.getByRole("link", { name: "Novo" }).click();
    await page.getByRole("button", { name: "+ Cadastrar cliente novo" }).click();
    await page.getByLabel("Razão social").fill("zz cliente teste e2e");
    await page.getByLabel("Cidade").fill("Cuiabá");
    await page.getByLabel("UF").fill("mt");
    await page.getByRole("button", { name: "Cadastrar e começar orçamento" }).click();
    await page.waitForURL(/\/orcamentos\/\d+$/);
    const id = page.url().split("/").pop();
    await page.getByRole("heading", { name: /Nº 1/ }).waitFor();
    await page.getByText(/ZZ CLIENTE TESTE E2E - \d\d\.\d\d\.\d\d/).waitFor();
    ok(`orçamento nº 1 do vendedor, registro "CLIENTE - DD.MM.AA" (id ${id})`);
    await semEncargos(page);

    // Item da tabela PAM CIF: TK9JGSAZ 100 → custo 298,44 × 1,5 = 447,67 → R$ 448.
    await adicionar(page, "TK9JGSAZ 100 6000", "TUBO TK9JGSAZ 100 6000", "12");
    await page.getByText("TUBO TK9JGSAZ 100 6000").first().waitFor();
    await page.getByText(/12 M × R\$ 448,00/).waitFor();
    ok("item da tabela PAM (CIF): preço = custo × 1,5 arredondado para cima (R$ 448,00/m)");

    // Angolini esgoto, coluna ESGOTO "UNITÁRIO C/IPI" (Victor, 09/12/2026): 80,14 × 1,5 = 120,21 → R$ 121.
    await adicionar(page, "ADAPTADOR FD PB JGS PVC 65", "ADAPTADOR FD PB JGS/PVC DN 65/DE 75", "4", "ESGOTO");
    await page.getByText(/4 UN × R\$ 121,00/).waitFor();
    ok("item Angolini com preço de ESGOTO c/ IPI (R$ 121,00)");

    // Avulso: custo 38 × 1,5 = R$ 57 (s/IPI 55,21, IPI 1,79).
    await page.getByRole("button", { name: "Item avulso" }).click();
    await page.getByLabel("Descrição (como sai na proposta)").fill("Joelho 45 graus ø 50 mm");
    await page.getByLabel("Custo c/ IPI").fill("38");
    await page.getByLabel(/^Quantidade/).fill("9");
    await page.getByRole("button", { name: "Adicionar ao orçamento" }).click();
    await page.getByText(/9 UN × R\$ 57,00 · s\/IPI R\$ 55,21 · IPI R\$ 1,79/).waitFor();
    ok("item avulso: 38 → R$ 57,00 (s/IPI 55,21 · IPI 1,79)");

    // Desconto: multiplicador 1,45 no avulso → 38 × 1,45 = 55,1 → R$ 56.
    await page.getByRole("button", { name: /JOELHO 45 GRAUS Ø 50 MM/ }).click(); // salvo em maiúsculas
    await page.getByLabel("Multiplicador", { exact: true }).fill("1,45");
    await page.getByRole("button", { name: "Salvar item" }).click();
    await page.getByText(/9 UN × R\$ 56,00/).waitFor();
    ok("desconto pelo multiplicador (1,45 → R$ 56,00) e margem recalculada");

    // UN não aceita fração.
    await page.getByRole("button", { name: /ADAPTADOR FD PB JGS\/PVC/ }).click();
    await page.getByLabel("Quantidade (UN)").last().fill("1,5");
    await page.getByRole("button", { name: "Salvar item" }).click();
    await page.getByText("Item em UN não aceita fração.").waitFor();
    ok("item em UN não aceita quantidade fracionada");
    await page.reload();

    // Prazo para todos + dados do cliente (completa o cadastro).
    await page.getByPlaceholder("dias ou IMEDIATO").fill("10");
    await page.getByRole("button", { name: "Aplicar", exact: true }).click();
    await page.getByText(/entrega 10 dias/).first().waitFor();
    await page.getByLabel("Contato").fill("Fulano Teste");
    await page.getByLabel("E-mail").fill("compras@teste.invalid");
    await page.getByLabel("Endereço").fill("Rua Teste, 100");
    await page.getByRole("button", { name: "boleto 30 dias (sujeito a análise de crédito)" }).click();
    await page.getByRole("button", { name: "Salvar cliente e condições" }).click();
    await page.getByText(/Salvo\. O que faltava no cadastro do cliente/).waitFor();
    await print(page, "f3-10-editor");
    ok("prazo de entrega para todos os itens; dados do cliente salvos");

    // PDF: nome do arquivo e valores.
    const r = await page.request.get(`${URL_BASE}/orcamentos/${id}/pdf`);
    assert.equal(r.status(), 200);
    assert.equal(r.headers()["content-type"], "application/pdf");
    const disp = decodeURIComponent(r.headers()["content-disposition"].split("filename*=UTF-8''")[1]);
    assert.match(disp, /^PROPOSTA - ZZ CLIENTE TESTE E2E - 1 - \d\d\.\d\d\.\d{4}\.pdf$/);
    const dir = mkdtempSync(join(tmpdir(), "e2e-"));
    writeFileSync(join(dir, "p.pdf"), await r.body());
    if (PRINTS) writeFileSync(`${PRINTS}/proposta-e2e.pdf`, await r.body());
    const texto = execFileSync("pdftotext", ["-layout", join(dir, "p.pdf"), "-"]).toString();
    // PDF todo em maiúsculas (menos e-mail).
    for (const v of ["TESTE VENDEDOR", "vendas3@mtsaneamento.com.br", "ZZ CLIENTE TESTE E2E", "FULANO TESTE", "448,00", "117,00", "56,00", "5.376,00", "R$ 6.348,00"]) {
      assert.ok(texto.includes(v), `PDF sem "${v}"`);
    }
    assert.ok(!/CUSTO|MARGEM/i.test(texto), "PDF não pode ter custo/margem");
    ok(`PDF: "${disp}", valores certos (total R$ 6.348,00) e sem custo`);
    const info = execFileSync("pdfinfo", [join(dir, "p.pdf")]).toString();
    assert.match(info, /Pages:\s+1\n/, "proposta em 1 página");
    assert.match(info, /Page size:\s+595\.28 x 841\.89/, "A4 em pé (vertical)");
    await page.getByRole("link", { name: "Baixar PDF" }).waitFor();
    assert.equal(await page.getByRole("button", { name: /WhatsApp do cliente|grupo ou outro contato/ }).count(), 0);
    await page.getByRole("button", { name: "entrada + 30/60 dias" }).waitFor();
    await page.getByRole("button", { name: "entrada + 30/60/90 dias" }).waitFor();
    ok("PDF A4 em pé e em 1 página; botão Baixar PDF (sem os de WhatsApp); condições entrada + 30/60 e 30/60/90");

    // Busca em ordem alfanumérica (DN em ordem natural).
    await page.getByPlaceholder(/Buscar item/).fill("C90JGS");
    await page.getByRole("button", { name: /CURVA-BOL C90JGS/ }).first().waitFor();
    const nomes = (await page.locator("ul button span.block.text-sm, ul button .font-medium").allInnerTexts()).filter((t) => /C90JGS/.test(t));
    const ordenado = [...nomes].sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true, sensitivity: "base" }));
    assert.ok(nomes.length > 3, `resultados: ${nomes.length}`);
    assert.deepEqual(nomes, ordenado, "busca em ordem alfanumérica");
    await page.getByPlaceholder(/Buscar item/).fill("");
    ok(`busca de itens em ordem alfanumérica (${nomes.length} curvas C90JGS, DN em ordem natural)`);

    // Status e nova versão.
    await page.getByRole("button", { name: "Marcar como enviado" }).click();
    await page.getByText("Enviado", { exact: true }).first().waitFor();
    await page.getByRole("button", { name: "Nova versão" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Criar nova versão" }).click();
    await page.waitForURL((u) => u.pathname !== `/orcamentos/${id}`);
    // A revisão não aparece ao lado do número (Victor, 17/11/2026): só no histórico de versões.
    await page.getByText(/^v2 · .* · atual$/).waitFor();
    assert.equal(await page.getByText("· v2").count(), 0);
    await page.getByText(/R\$ 6\.348,00/).first().waitFor();
    ok("nova versão (v2) com os mesmos itens; v1 fica no histórico");
    await page.goto(`${URL_BASE}/orcamentos/${id}`);
    await page.getByText(/Esta é uma versão antiga/).waitFor();
    assert.equal(await page.getByRole("button", { name: "Adicionar ao orçamento" }).count(), 0);
    ok("versão antiga fica só para consulta");

    await page.goto(`${URL_BASE}/orcamentos`);
    await page.getByText(/ZZ CLIENTE TESTE E2E/).first().waitFor();
    await print(page, "f3-11-lista");
    ok("lista de orçamentos mostra a versão atual");
    await ctx.close();
  }

  {
    const ctx = await navegador.newContext({ ...devices["iPhone 13"] });
    const page = await ctx.newPage();
    await entrar(page, ESTOQUE);
    assert.equal(await page.getByRole("link", { name: "Orçamentos" }).count(), 0);
    await page.goto(`${URL_BASE}/orcamentos`);
    await page.waitForURL(`${URL_BASE}/`);
    const r = await page.request.get(`${URL_BASE}/orcamentos/1/pdf`);
    assert.equal(r.status(), 403);
    ok("estoque não vê a aba Orçamentos, não abre orçamentos nem baixa PDF");
    await ctx.close();
  }

  await navegador.close();
  console.log(`\n${n} verificações OK`);
}

main().catch((e) => {
  console.error("FALHOU:", e.message.split("\n").slice(0, 4).join("\n"));
  process.exit(1);
});
