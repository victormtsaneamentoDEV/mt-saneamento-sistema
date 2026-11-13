/* eslint-disable @typescript-eslint/no-require-imports -- script Node (CommonJS) que usa o Playwright já instalado na máquina */
/**
 * "Montar com IA" no orçamento, com o simulador da API (e2e/mock-anthropic.cjs) no lugar da Anthropic.
 * O servidor do app precisa subir com ANTHROPIC_BASE_URL=http://127.0.0.1:4010 e ANTHROPIC_API_KEY=teste,
 * e o simulador com MOCK_ATRASO_MS=1500 (para dar tempo de ver o painel "IA trabalhando").
 *   E2E_SENHA=... E2E_VENDAS=... MOCK_LOG=/tmp/ia.log node e2e/ia-orcamento.cjs
 */
const { chromium, devices } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const URL_BASE = process.env.E2E_URL ?? "http://localhost:3000";
const { E2E_SENHA: SENHA, E2E_VENDAS: VENDAS, MOCK_LOG } = process.env;
// Modelo/esforço esperados (o padrão é Haiku 5.5 no esforço máximo; troque com E2E_IA_MODELO / E2E_IA_ESFORCO).
const MODELO = process.env.E2E_IA_MODELO ?? "claude-haiku-5-5";
const ESFORCO = process.env.E2E_IA_ESFORCO ?? "max";


// Desde 13/11/2026 o orçamento novo soma impostos, frete e despesas no preço (por dentro).
// Este teste confere a regra do multiplicador, então desliga essa chave logo depois de criar o orçamento.
async function semEncargos(page) {
  await page.getByLabel("Somar impostos, frete, despesas e lucro de 10% nos preços").uncheck();
  await page.getByRole("button", { name: "Salvar cliente e condições" }).click();
  await page.getByText("Salvo. O que faltava").waitFor();
}

(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext({ ...devices["iPhone 13"] })).newPage();
  let n = 0;
  const ok = (m) => (n++, console.log(`ok - ${m}`));

  await page.goto(`${URL_BASE}/entrar`);
  await page.getByLabel("E-mail").fill(VENDAS);
  await page.getByLabel("Senha").fill(SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(`${URL_BASE}/`);

  await page.goto(`${URL_BASE}/orcamentos`);
  await page.getByRole("link", { name: "Novo" }).click();
  await page.getByRole("button", { name: "+ Cadastrar cliente novo" }).click();
  await page.getByLabel("Razão social").fill("zz cliente teste e2e");
  await page.getByLabel("Cidade").fill("Cuiabá");
  await page.getByLabel("UF").fill("mt");
  await page.getByRole("button", { name: "Cadastrar e começar orçamento" }).click();
  await page.waitForURL(/\/orcamentos\/\d+$/);
  await semEncargos(page);

  await page.getByRole("button", { name: "Montar com IA" }).click();
  await page
    .getByLabel("Pedido do cliente")
    .fill("Bom dia, preciso de:\n3 curvas 90 bolsa DN 200\n2 tubos flange-ponta DN 150 x 2,30 m\n1 motobomba 140 m3/h");
  await page.getByRole("button", { name: "Ler pedido com IA" }).click();
  // Enquanto lê: painel com a borda viva, frases tiradas do próprio pedido e o tempo correndo.
  const painel = page.getByRole("status").filter({ hasText: "Pode levar 1 a 2 minutos" });
  await painel.getByText("Lendo o pedido…").waitFor();
  await painel.getByText("Procurando “3 curvas 90 bolsa DN 200”…").waitFor({ timeout: 10000 });
  if (process.env.E2E_PRINTS) await painel.screenshot({ path: `${process.env.E2E_PRINTS}/ia-trabalhando.png` });
  ok("enquanto a IA lê, aparece o painel com o que ela está fazendo");
  await page.getByText("2 de 4 itens encontrados.").waitFor({ timeout: 60000 });
  assert.equal(await painel.count(), 0, "o painel some quando a IA termina");
  ok("IA lê o pedido e devolve o rascunho (2 de 4 encontrados)");

  await page.getByText("CURVA-BOL C90JGS_NG 200", { exact: true }).waitFor();
  await page.getByText("TUBO TFP.10/16 150 2300", { exact: true }).waitFor();
  await page.getByText("Não encontrado: 1 motobomba 140 m³/h").waitFor();
  await page.getByText("Não encontrado: 1 curva inventada").waitFor();
  await page.getByText(/não achei esse item na busca: adicione à mão/).waitFor();
  assert.ok(await page.getByRole("checkbox", { name: "Adicionar motobomba 140 m³/h" }).isDisabled());
  assert.ok(await page.getByRole("checkbox", { name: "Adicionar CURVA INVENTADA" }).isDisabled());
  ok("item inventado pela IA (chave que a busca não devolveu) e item fora do catálogo não podem ser adicionados");

  await page.getByRole("button", { name: "Adicionar 2 itens ao orçamento" }).click();
  await page.getByText("2 itens entraram no orçamento.").waitFor();
  // Curva: 491,75 × 1,5 = 737,63 → R$ 738.
  await page.getByText(/3 UN × R\$ 738,00/).waitFor();
  await page.getByText(/2 UN × R\$ [\d.]+,00/).first().waitFor();
  const lista = await page.locator("main").innerText();
  assert.match(lista, /TUBO TFP\.10\/16 150 2300/);
  ok("itens marcados entram no orçamento com o preço normal (curva 3 × R$ 738) e o tubo fabricado");

  const reqs = fs.readFileSync(MOCK_LOG, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const r0 = reqs[0];
  assert.equal(r0.body.model, MODELO);
  assert.equal(r0.body.output_config.effort, ESFORCO);
  assert.deepEqual(r0.body.tools.map((t) => t.name).sort(), ["buscar_itens", "calcular_tubo_fabricado", "propor_itens"]);
  if (MODELO === "claude-haiku-5-5") {
    assert.equal(r0.body.fallbacks, undefined, "Haiku 5.5 não tem fallback de recusa");
  } else {
    assert.equal(r0.body.fallbacks, "default");
    assert.match(r0.headers.beta ?? "", /server-side-fallback-2026-07-01/);
  }
  assert.equal(r0.headers.key, "presente");
  assert.match(r0.body.system[0].text, /orçamentista da MT Saneamento/);
  assert.match(JSON.stringify(r0.body.messages), /3 curvas 90 bolsa DN 200/);
  assert.ok(reqs.length >= 4, `voltas da IA: ${reqs.length}`);
  ok(`chamada certa à API: modelo ${MODELO}, esforço ${ESFORCO}, 3 ferramentas, ${reqs.length} voltas`);

  await page.goto(`${URL_BASE}/mais`);
  await page.getByText("Meus dados da proposta").waitFor();
  assert.equal(await page.getByText("Inteligência artificial").count(), 0);
  await page.goto(`${URL_BASE}/mais/ia`);
  await page.waitForURL(`${URL_BASE}/mais`);
  ok("só o admin vê e muda a configuração da IA");

  await b.close();
  console.log(`\n${n} verificações ok`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
