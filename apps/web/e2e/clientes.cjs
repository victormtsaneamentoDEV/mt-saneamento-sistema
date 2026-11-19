// Clientes: menu "Clientes" (abaixo de Orçamentos), cadastro com CNPJ e link da Receita, ficha com edição,
// CNPJ repetido barrado, busca e "Novo orçamento para este cliente". Cliente de teste: ZZ CLIENTE CADASTRO E2E
// (apagado pela bateria). Uso: E2E_SENHA=... E2E_VENDAS=... node e2e/clientes.cjs
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const URL_BASE = process.env.E2E_URL ?? "http://localhost:3000";
const CNPJ = "98765432000198";
let n = 0;
const ok = (m) => { n++; console.log("ok", m); };

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  try {
    await page.goto(`${URL_BASE}/entrar`);
    await page.getByLabel("E-mail").fill(process.env.E2E_VENDAS);
    await page.getByLabel("Senha").fill(process.env.E2E_SENHA);
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL(`${URL_BASE}/`);

    // Menu do computador: Clientes logo depois de Orçamentos.
    const menu = page.getByRole("navigation", { name: "Principal" }).last();
    const rotulos = await menu.getByRole("link").allInnerTexts();
    const iOrc = rotulos.findIndex((t) => t.includes("Orçamentos"));
    assert.ok(iOrc >= 0 && rotulos[iOrc + 1].includes("Clientes"), rotulos.join(" | "));
    await menu.getByRole("link", { name: "Clientes" }).click();
    await page.getByRole("heading", { name: "Clientes" }).waitFor();
    ok("menu: Clientes logo abaixo de Orçamentos");

    await page.getByRole("link", { name: "Novo cliente" }).click();
    await page.getByLabel("CNPJ ou CPF").fill("98.765.432/0001-98");
    assert.equal(await page.getByRole("link", { name: /Consultar CNPJ na Receita/ }).count(), 1);
    await page.getByLabel("Razão social").fill("zz cliente cadastro e2e ltda");
    await page.getByLabel("Cidade").fill("Cuiabá");
    await page.getByLabel("UF").fill("mt");
    await page.getByRole("button", { name: "Cadastrar cliente" }).click();
    await page.waitForURL(/\/clientes\/\d+\?novo=1/);
    await page.getByText("Cliente cadastrado.").waitFor();
    assert.equal(await page.getByLabel("Razão social").inputValue(), "ZZ CLIENTE CADASTRO E2E LTDA");
    assert.equal(await page.getByLabel("CNPJ ou CPF").inputValue(), CNPJ);
    ok("cadastro com CNPJ (link da Receita), em maiúsculas");

    await page.getByLabel("Contato").fill("Fulano Teste");
    await page.getByRole("button", { name: "Salvar alterações" }).click();
    await page.getByText("Salvo.").waitFor();
    ok("ficha: editar e salvar");

    await page.goto(`${URL_BASE}/clientes/novo`);
    await page.getByLabel("CNPJ ou CPF").fill(CNPJ);
    await page.getByLabel("Razão social").fill("ZZ CLIENTE CADASTRO E2E DUPLICADO");
    await page.getByRole("button", { name: "Cadastrar cliente" }).click();
    await page.getByText(/Já existe cliente com esse CNPJ\/CPF: ZZ CLIENTE CADASTRO E2E LTDA/).waitFor();
    ok("CNPJ repetido é barrado");

    await page.goto(`${URL_BASE}/clientes?q=${CNPJ.slice(0, 8)}`);
    await page.getByRole("link", { name: /ZZ CLIENTE CADASTRO E2E LTDA/ }).click();
    await page.getByRole("button", { name: "Novo orçamento para este cliente" }).click();
    await page.waitForURL(/\/orcamentos\/\d+$/);
    assert.equal(await page.getByLabel("Razão social").inputValue(), "ZZ CLIENTE CADASTRO E2E LTDA");
    ok("busca pelo CNPJ e novo orçamento já com o cliente");
    console.log(`clientes: ${n} verificações ok`);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
