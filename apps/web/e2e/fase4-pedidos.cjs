/* eslint-disable @typescript-eslint/no-require-imports -- script Node (CommonJS) que usa o Playwright já instalado na máquina */
/**
 * Fase 4 (pedidos) no navegador, contra o Supabase real. Antes, prepare os dados de TESTE:
 *   produto ZZ-TESTE-E2E-1 com 10 UN na PAM, cliente "ZZ CLIENTE TESTE E2E" e orçamento ENVIADO nº 990001
 *   do usuário de vendas com 2 itens (3 UN do produto ZZ + 2 UN de item avulso).
 *   E2E_URL=... E2E_SENHA=... E2E_VENDAS=... E2E_ESTOQUE=... node e2e/fase4-pedidos.cjs [pasta-prints]
 */
const { chromium, devices } = require("playwright");
const assert = require("node:assert/strict");

const URL_BASE = process.env.E2E_URL ?? "http://localhost:3000";
const { E2E_SENHA: SENHA, E2E_VENDAS: VENDAS, E2E_ESTOQUE: ESTOQUE } = process.env;
const PRINTS = process.argv[2];
const print = async (page, nome) => PRINTS && page.screenshot({ path: `${PRINTS}/${nome}.png`, fullPage: true });

async function entrar(page, email) {
  await page.goto(`${URL_BASE}/entrar`);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(`${URL_BASE}/`);
}

async function saldoFicha(page) {
  await page.goto(`${URL_BASE}/estoque/ZZ-TESTE-E2E-1`);
  return page.locator("main").innerText();
}

async function main() {
  const navegador = await chromium.launch();
  let n = 0;
  const ok = (m) => (n++, console.log(`ok - ${m}`));

  const ctxV = await navegador.newContext({ ...devices["iPhone 13"] });
  const v = await ctxV.newPage();
  v.on("dialog", (d) => d.accept(d.type() === "prompt" ? "teste" : undefined));
  await entrar(v, VENDAS);

  const ctxE = await navegador.newContext({ ...devices["iPhone 13"] });
  const e = await ctxE.newPage();
  await entrar(e, ESTOQUE);

  // 1) Aprovar o orçamento abre o pedido e reserva o item que tem produto do estoque.
  await v.goto(`${URL_BASE}/orcamentos?q=990001`);
  await v.getByRole("link", { name: /ZZ CLIENTE TESTE E2E/ }).first().click();
  await v.getByRole("button", { name: "Aprovado (vendeu)" }).click();
  await v.getByRole("dialog").getByRole("button", { name: "Confirmar venda" }).click();
  await v.waitForURL(/\/pedidos\/\d+\?novo=1/);
  const pedidoUrl = v.url().replace(/\?.*$/, "");
  await v.getByText(/Venda registrada/).waitFor();
  await v.getByText(/reservado 3 PAM/).waitFor();
  await v.getByText("Pendente").first().waitFor();
  await print(v, "01-pedido-novo");
  ok("aprovar cria o pedido, reserva 3 UN da PAM e deixa o item avulso pendente");

  // 2) Leandro (estoque) vê a reserva na ficha e o aviso, mas não conduz o pedido.
  let ficha = await saldoFicha(e);
  assert.match(ficha, /3 reservado para pedidos · disponível 7/);
  ok("ficha do estoque mostra 3 reservado e 7 disponível");
  await e.goto(`${URL_BASE}/pedidos/avisos`);
  await e.getByText(/Novo pedido nº \d+: ZZ CLIENTE TESTE E2E.*Itens reservados/).first().waitFor();
  ok("estoque recebe aviso do novo pedido");
  await e.goto(pedidoUrl);
  await e.getByText("As etapas do pedido são conduzidas pelos vendedores.").waitFor();
  assert.equal(await e.getByRole("button", { name: /Avançar/ }).count(), 0);
  ok("estoque não tem botões de etapa");

  // 3) Conferência: confirmar bloqueado até definir o item avulso.
  await v.goto(pedidoUrl);
  await v.getByRole("button", { name: "Avançar para Conferência" }).click();
  await v.getByRole("button", { name: "Avançar para Confirmado" }).waitFor();
  assert.ok(await v.getByRole("button", { name: "Avançar para Confirmado" }).isDisabled());
  await v.getByText(/Falta definir 1 item/).waitFor();
  ok("confirmado bloqueado com item pendente");
  // O item pendente já aparece com as opções abertas.
  await v.getByRole("button", { name: "Encomendar" }).click();
  await v.getByText("Encomendar").first().waitFor();
  await v.getByRole("button", { name: "Avançar para Confirmado" }).click();
  await v.getByRole("button", { name: "Avançar para Pago" }).waitFor();
  ok("item avulso marcado como encomendar e pedido confirmado");

  // 4) Pagamento: entrada + 3 parcelas; Pago só depois da entrada recebida.
  assert.ok(await v.getByRole("button", { name: "Avançar para Pago" }).isDisabled());
  await v.getByRole("link", { name: "Pagamento" }).click();
  await v.getByLabel("Entrada (R$)").fill("100,00");
  await v.getByLabel("Parcelas").selectOption("3");
  await v.getByLabel("1º vencimento").fill("2026-12-10");
  await v.getByRole("button", { name: "Lançar pagamento" }).click();
  await v.getByText("Parcela 3").waitFor();
  const textoPag = await v.locator("main").innerText();
  // total 3×160 + 2×80 = 640 → restante 540 em 3× 180
  assert.match(textoPag, /Parcela 1[\s\S]*R\$\s180,00/);
  assert.match(textoPag, /Vence 10\/02\/2027/);
  ok("entrada de R$ 100 + 3 parcelas de R$ 180 com vencimentos mensais");
  await v.getByRole("checkbox", { name: "Recebido" }).first().click();
  await v.getByText(/Recebido R\$\s100,00 de R\$\s640,00/).waitFor();
  await v.getByRole("button", { name: "Avançar para Pago" }).click();
  await v.getByRole("button", { name: "Avançar para Enviado" }).waitFor();
  ok("entrada recebida libera a etapa Pago");

  // 5) Enviado: pede NF/transportadora e baixa o estoque.
  await v.getByRole("button", { name: "Avançar para Enviado" }).click();
  await v.getByLabel("Nota fiscal").first().fill("12345");
  await v.getByLabel("Transportadora").first().fill("Transportadora Teste");
  await print(v, "02-envio");
  await v.getByRole("button", { name: "Confirmar envio e baixar estoque" }).click();
  await v.getByRole("button", { name: "Avançar para Entregue" }).waitFor();
  await v.getByRole("link", { name: "Itens" }).click();
  await v.getByText(/baixado 3 PAM/).waitFor();
  assert.equal(await v.getByLabel("Mais ações do pedido").count(), 0); // sem voltar nem cancelar
  await v.getByRole("link", { name: "Entrega" }).click();
  await v.getByLabel("Nota fiscal").waitFor();
  assert.equal(await v.getByLabel("Nota fiscal").inputValue(), "12345");
  ok("enviado baixa a reserva, grava a NF e não deixa voltar nem cancelar");

  ficha = await saldoFicha(e);
  assert.match(ficha, /Pedido nº \d+ — ZZ CLIENTE TESTE E2E/);
  assert.doesNotMatch(ficha, /reservado para pedidos/);
  ok("ficha do estoque mostra a saída com motivo do pedido e sem reserva");

  // 6) Entregue + comentário + avisos.
  await v.getByRole("button", { name: "Avançar para Entregue" }).click();
  await v.getByText("Entregue · pedido concluído").waitFor();
  await v.getByRole("link", { name: "Histórico" }).click();
  await v.getByPlaceholder("Escrever um comentário…").fill("Cliente recebeu tudo certo");
  await v.getByRole("button", { name: "Enviar", exact: true }).click();
  await v.getByText("Cliente recebeu tudo certo", { exact: true }).waitFor();
  await v.getByText("ZZ ITEM AVULSO E2E → Encomendar").waitFor();
  await print(v, "03-entregue");
  ok("entregue e comentário no histórico");

  await e.goto(`${URL_BASE}/pedidos/avisos`);
  await e.getByText(/enviado/i).first().waitFor();
  ok("estoque é avisado do envio");

  await v.goto(`${URL_BASE}/pedidos?f=encerrados`);
  await v.getByText("ZZ CLIENTE TESTE E2E").locator("visible=true").first().waitFor();
  ok("pedido aparece em Entregues e cancelados");

  await v.goto(`${URL_BASE}/orcamentos?q=990001`);
  await v.getByRole("link", { name: /ZZ CLIENTE TESTE E2E/ }).first().click();
  await v.getByRole("link", { name: /Vendido\. Abrir o pedido nº/ }).waitFor();
  assert.equal(await v.getByRole("button", { name: /Apagar orçamento/ }).count(), 0);
  ok("orçamento aprovado mostra o link do pedido e não pode ser apagado");

  await navegador.close();
  console.log(`\n${n} verificações ok`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
