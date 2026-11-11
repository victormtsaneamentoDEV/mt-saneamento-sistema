/* eslint-disable @typescript-eslint/no-require-imports -- script Node (CommonJS) que usa o Playwright já instalado na máquina */
/**
 * Fase 2 no navegador (celular): lançar entrada/saída, saldo negativo com confirmação, ajuste, transferência,
 * lote, conferência do dia e inventário. Usa um produto de TESTE (ZZ-TESTE-E2E-1, UN, sem movimentos).
 *   E2E_URL=... E2E_SENHA=... E2E_VENDAS=... E2E_ESTOQUE=... E2E_DIA_VAZIO=2026-01-01 node e2e/fase2.cjs [pasta-prints]
 */
const { chromium, devices } = require("playwright");
const assert = require("node:assert/strict");

const URL_BASE = process.env.E2E_URL ?? "http://localhost:3000";
const { E2E_SENHA: SENHA, E2E_VENDAS: VENDAS, E2E_ESTOQUE: ESTOQUE } = process.env;
const DIA_VAZIO = process.env.E2E_DIA_VAZIO ?? "2026-01-01";
const CODIGO = "ZZ-TESTE-E2E-1";
const PRINTS = process.argv[2];

const print = async (page, nome) => PRINTS && page.screenshot({ path: `${PRINTS}/${nome}.png` });

async function entrar(page, email) {
  await page.goto(`${URL_BASE}/entrar`);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(`${URL_BASE}/`);
}

/** Saldo grande da ficha do produto. */
async function saldoFicha(page) {
  return (await page.locator("p.text-3xl").first().textContent()).trim();
}

async function main() {
  const navegador = await chromium.launch();
  let n = 0;
  const ok = (m) => (n++, console.log(`ok - ${m}`));

  {
    const ctx = await navegador.newContext({ ...devices["iPhone 13"] });
    const page = await ctx.newPage();
    await entrar(page, ESTOQUE);
    const ficha = `${URL_BASE}/estoque/${CODIGO}`;

    // Entrada: 3 toques (Entrada → digita → Confirmar).
    await page.goto(ficha);
    let toques = 0;
    await page.getByRole("link", { name: "Entrada" }).click(); toques++;
    await page.getByLabel("Quantidade (UN)").fill("10");
    await print(page, "f2-01-lancar-entrada");
    await page.getByRole("button", { name: "Confirmar", exact: true }).click(); toques++;
    await page.getByText("Entrada de 10 UN lançada.").locator("visible=true").waitFor();
    assert.equal(await saldoFicha(page), "10");
    ok(`entrada de 10 em ${toques} toques + digitar (PAM sugerida automaticamente)`);
    await print(page, "f2-02-ficha-depois");

    // Saída sugere a marca com saldo.
    await page.getByRole("link", { name: "Saída" }).click();
    await page.getByLabel("Quantidade (UN)").fill("3");
    await page.getByRole("button", { name: "Confirmar", exact: true }).click();
    await page.getByText("Saída de 3 UN lançada.").locator("visible=true").waitFor();
    assert.equal(await saldoFicha(page), "7");
    ok("saída de 3 (saldo 7)");

    // Fração em UN é recusada.
    await page.getByRole("link", { name: "Saída" }).click();
    await page.getByLabel("Quantidade (UN)").fill("1,5");
    await page.getByRole("button", { name: "Confirmar", exact: true }).click();
    await page.getByText(/não aceitam quantidade fracionada/).locator("visible=true").waitFor();
    ok("UN não aceita 1,5");

    // Saída que deixa negativo: pede confirmação; ao mudar a quantidade, pede de novo.
    await page.getByLabel("Quantidade (UN)").fill("20");
    await page.getByRole("button", { name: "Confirmar", exact: true }).click();
    await page.getByText(/PAM tem 7 UN\. Depois deste lançamento ficará com -13/).locator("visible=true").waitFor();
    await print(page, "f2-03-confirmar-negativo");
    await page.getByLabel("Quantidade (UN)").fill("21");
    assert.equal(await page.getByRole("button", { name: "Confirmar mesmo com saldo negativo" }).count(), 0);
    ok("mudou a quantidade → a confirmação anterior não vale");
    // Voltou para o mesmo valor do aviso: a confirmação já vale para ele.
    await page.getByLabel("Quantidade (UN)").fill("20");
    await page.getByRole("button", { name: "Confirmar mesmo com saldo negativo" }).click();
    await page.getByText("Saída de 20 UN lançada.").locator("visible=true").waitFor();
    assert.equal(await saldoFicha(page), "-13");
    await page.getByText("Negativo", { exact: true }).locator("visible=true").first().waitFor();
    ok("saída que deixa negativo exige confirmação e aparece como NEGATIVO");

    // Ajuste + exige motivo (chip rápido).
    await page.getByRole("link", { name: "Ajuste", exact: true }).click();
    await page.getByRole("link", { name: /Ajuste \(\+\)/ }).click(); // tela "Ajustar produto" → lançamento de ajuste (+)
    await page.waitForURL(/tipo=AJUSTE_ENTRADA/);
    await page.getByLabel("Quantidade (UN)").fill("13");
    await page.getByRole("button", { name: "Confirmar", exact: true }).click();
    await page.getByText("Informe o motivo.").locator("visible=true").waitFor();
    await page.getByRole("button", { name: "Contagem física" }).click();
    await page.getByRole("button", { name: "Confirmar", exact: true }).click();
    await page.getByText("Ajuste (+) de 13 UN lançada.").locator("visible=true").waitFor();
    assert.equal(await saldoFicha(page), "0");
    ok("ajuste exige motivo; com motivo zera o negativo");

    // Transferência entre marcas.
    await page.getByRole("link", { name: "Entrada" }).click();
    await page.getByLabel("Quantidade (UN)").fill("5");
    await page.getByRole("button", { name: "Confirmar", exact: true }).click();
    await page.getByText("Entrada de 5 UN lançada.").locator("visible=true").waitFor();
    await page.getByRole("link", { name: "Ajuste", exact: true }).click();
    await page.getByRole("link", { name: /Trocar marca/ }).click();
    await page.waitForURL(/tipo=TRANSFERENCIA/);
    await page.getByRole("group", { name: "Entra na marca" }).getByRole("button", { name: /SEM MARCA/ }).click();
    await page.getByLabel("Quantidade (UN)").fill("2");
    await page.getByRole("button", { name: "Etiqueta/marca conferida" }).click();
    await print(page, "f2-04-transferir");
    await page.getByRole("button", { name: "Confirmar", exact: true }).click();
    await page.getByText("Transferência de 2 UN lançada.").locator("visible=true").waitFor();
    assert.equal(await saldoFicha(page), "5");
    await page.getByText(/^PAM$/).locator("visible=true").waitFor();
    const linhaSem = page.locator("div", { hasText: /^SEM MARCA2$/ });
    assert.equal(await linhaSem.count() > 0, true);
    ok("transferência PAM → SEM MARCA (total continua 5)");

    // Lote.
    await page.goto(`${URL_BASE}/estoque/lote`);
    await page.getByLabel("Nota fiscal / documento (obrigatório)").fill("NF E2E-1");
    await page.getByPlaceholder("Adicionar produto ao lote").fill("ZZ TESTE");
    await page.getByRole("button", { name: /ZZ PRODUTO DE TESTE E2E/ }).click();
    await page.getByLabel("Quantidade").fill("1");
    await print(page, "f2-05-lote");
    await page.getByRole("button", { name: "Lançar 1 item" }).click();
    await page.getByText("1 item lançado (NF E2E-1).").locator("visible=true").waitFor();
    ok("lote com nota fiscal (baixa)");

    // Conferência do dia: hoje lista os lançamentos; confere um dia vazio de teste.
    await page.goto(`${URL_BASE}/estoque/dia`);
    await page.getByText("ZZ PRODUTO DE TESTE E2E").locator("visible=true").first().waitFor();
    await print(page, "f2-06-dia");
    ok("conferência do dia lista os lançamentos de hoje com quem lançou");
    await page.goto(`${URL_BASE}/estoque/dia?data=${DIA_VAZIO}`);
    await page.getByText("Nenhum lançamento neste dia.").locator("visible=true").waitFor();
    await page.getByRole("button", { name: "Conferi tudo — fechar o dia" }).click();
    await page.getByText(/Conferido por Teste Estoque/).locator("visible=true").waitFor();
    ok("conferir o dia registra quem conferiu");

    // Inventário: conta PAM 6 (sistema 2) → ajuste +4.
    await page.goto(`${URL_BASE}/estoque/inventario`);
    await page.getByLabel("Nome").fill("E2E inventário");
    await page.getByRole("button", { name: "Começar inventário" }).click();
    await page.waitForURL(/\/estoque\/inventario\/\d+$/);
    await page.getByPlaceholder("Adicionar produto para contar").fill("ZZ TESTE");
    await page.getByRole("button", { name: /ZZ PRODUTO DE TESTE E2E/ }).click();
    await page.getByLabel("Contado PAM").fill("6");
    await page.getByRole("button", { name: "Salvar" }).click();
    await page.getByText("Salvo").locator("visible=true").waitFor();
    await page.reload();
    await page.getByText(/sistema 2 → contado 6/).locator("visible=true").waitFor();
    await print(page, "f2-07-inventario");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Finalizar inventário" }).click();
    await page.getByText("Inventário finalizado. Os ajustes já estão no estoque.").locator("visible=true").waitFor();
    await page.goto(ficha);
    // PAM 6 (contado) + SEM MARCA 2 (não contada, fica como está) = 8.
    assert.equal(await saldoFicha(page), "8");
    await page.getByText(/Inventário #\d+: E2E inventário/).locator("visible=true").first().waitFor();
    ok("inventário: diferença +4 na PAM gerou ajuste com motivo (total 8; marca não contada fica como está)");
    await ctx.close();
  }

  {
    const ctx = await navegador.newContext({ ...devices["iPhone 13"] });
    const page = await ctx.newPage();
    await entrar(page, VENDAS);
    await page.goto(`${URL_BASE}/estoque/${CODIGO}`);
    await page.getByText("Saldo por marca").locator("visible=true").waitFor();
    assert.equal(await page.getByRole("link", { name: "Entrada" }).count(), 0);
    await page.goto(`${URL_BASE}/estoque/lancar?codigo=${CODIGO}`);
    await page.waitForURL(/\/estoque$/);
    ok("vendas não vê os botões de lançar e não abre a tela de lançamento");
    await page.goto(`${URL_BASE}/estoque/dia?data=${DIA_VAZIO}`);
    await page.getByText(/Conferido por Teste Estoque/).locator("visible=true").waitFor();
    assert.equal(await page.getByRole("button", { name: /Conferi/ }).count(), 0);
    ok("vendas vê quem conferiu, mas não confere");
    await ctx.close();
  }

  await navegador.close();
  console.log(`\n${n} verificações OK`);
}

main().catch((e) => {
  console.error("FALHOU:", e.message.split("\n").slice(0, 4).join("\n"));
  process.exit(1);
});
