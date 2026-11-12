/* eslint-disable @typescript-eslint/no-require-imports -- script Node (CommonJS) que usa o Playwright já instalado na máquina */
/**
 * Fase 6 no navegador (servidor de produção: `next start`), contra o Supabase real.
 * Usa o produto de TESTE ZZ-TESTE-E2E-1 (10 UN na PAM) — prepare antes e apague depois.
 *   E2E_URL=... E2E_SENHA=... E2E_VENDAS=... E2E_ESTOQUE=... node e2e/fase6.cjs [pasta-prints]
 */
const { chromium, devices } = require("playwright");
const assert = require("node:assert/strict");

const URL_BASE = process.env.E2E_URL ?? "http://localhost:3000";
const { E2E_SENHA: SENHA, E2E_VENDAS: VENDAS, E2E_ESTOQUE: ESTOQUE } = process.env;
const PRINTS = process.argv[2];
const print = async (page, nome) => PRINTS && page.screenshot({ path: `${PRINTS}/${nome}.png`, fullPage: true });
const CODIGO = "ZZ-TESTE-E2E-1";

async function entrar(page, email) {
  await page.goto(`${URL_BASE}/entrar`);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(`${URL_BASE}/`);
}

async function saldoPam(page) {
  await page.goto(`${URL_BASE}/estoque/${CODIGO}`);
  const t = await page.locator("main").innerText();
  return Number(/PAM\s*\n?\s*([\d.,]+)/.exec(t)[1].replace(",", "."));
}

const temCatalogo = (page) =>
  page.evaluate(
    () =>
      new Promise((ok) => {
        const o = indexedDB.open("mt-saneamento");
        o.onsuccess = () => {
          const db = o.result;
          if (![...db.objectStoreNames].includes("catalogo")) return (db.close(), ok("sem-loja"));
          const g = db.transaction("catalogo").objectStore("catalogo").count();
          g.onsuccess = () => (db.close(), ok(g.result));
        };
        o.onerror = () => ok("erro");
      }),
  );

async function main() {
  const navegador = await chromium.launch();
  let n = 0;
  const ok = (m) => (n++, console.log(`ok - ${m}`));

  // ---------------- Estoque: sem internet → fila → volta a internet → envia sozinho
  {
    const ctx = await navegador.newContext({ ...devices["Pixel 7"] });
    const page = await ctx.newPage();
    await entrar(page, ESTOQUE);
    await page.goto(`${URL_BASE}/estoque`);
    // Service worker ativo e catálogo baixado no aparelho.
    await page.evaluate(() => navigator.serviceWorker.ready);
    // Espera a lista de produtos ser gravada no aparelho (o app baixa sozinho ao abrir).
    for (let t = 0; ; t++) {
      if ((await temCatalogo(page)) === 1) break;
      if (t > 60) throw new Error("A lista de produtos não foi gravada no aparelho.");
      await page.waitForTimeout(500);
    }
    ok("app registra o service worker e guarda a lista de produtos no aparelho");
    const antes = await saldoPam(page);
    // Garante que a página /offline (e seus arquivos) já está no cache.
    await page.goto(`${URL_BASE}/offline`);
    await page.getByRole("heading", { name: "Lançar sem internet" }).waitFor();
    await page.reload();
    await page.getByRole("heading", { name: "Lançar sem internet" }).waitFor();

    await ctx.setOffline(true);
    await page.goto(`${URL_BASE}/estoque/lancar`).catch(() => undefined);
    await page.waitForURL(`${URL_BASE}/offline`);
    await page.getByText("Sem internet", { exact: true }).waitFor();
    ok("sem internet, qualquer tela abre o “Lançar sem internet”");

    await page
      .getByLabel("Produto")
      .waitFor({ timeout: 15000 })
      .catch(async (e) => {
        console.log("TELA:", await page.locator("main").innerText());
        throw e;
      });
    await page.getByLabel("Produto").fill("zz produto teste");
    await page.getByRole("button", { name: /ZZ PRODUTO DE TESTE E2E/ }).click();
    await page.getByRole("button", { name: /^PAM/ }).click();
    await page.getByLabel(/Quantidade/).fill("2");
    await page.getByLabel("Motivo").fill("Teste E2E sem internet");
    await page.getByRole("button", { name: "Guardar saída" }).click();
    await page.getByText("Guardado no aparelho").waitFor();
    await page.getByText("Aguardando envio (1)").waitFor();
    await print(page, "01-offline-fila");
    ok("saída guardada na fila do aparelho");

    await ctx.setOffline(false);
    await page.getByRole("button", { name: "Enviar agora" }).click();
    await page.getByText("Aguardando envio (0)").waitFor({ timeout: 20000 });
    ok("internet voltou: fila enviada");

    const depois = await saldoPam(page);
    assert.equal(depois, antes - 2);
    await page.getByText("Teste E2E sem internet").first().waitFor();
    ok(`saldo da PAM baixou 2 (${antes} → ${depois}) com o motivo digitado`);

    // O código de barras foi retirado do sistema (pedido do Victor em 10/11/2026).
    assert.equal((await page.request.get(`${URL_BASE}/estoque/etiquetas`, { maxRedirects: 0 })).status(), 404);
    await page.goto(`${URL_BASE}/estoque`);
    assert.equal(await page.getByRole("button", { name: /Ler código/ }).count(), 0);
    ok("sem etiquetas nem leitor de código de barras");

    await page.goto(`${URL_BASE}/mais/ajuda`);
    await page.getByText("Para lançar, use Entrada ou Saída no Início", { exact: false }).first().waitFor();
    await print(page, "02-guia-estoque");
    ok("guia rápido mostra primeiro a parte do estoque");

    assert.equal((await page.request.get(`${URL_BASE}/mais/backup/arquivo`)).status(), 403);
    ok("só o admin baixa o backup completo");
    await ctx.close();
  }

  // ---------------- Vendas: busca global e notificações
  {
    const ctx = await navegador.newContext({ ...devices["Pixel 7"], permissions: ["notifications"] });
    const page = await ctx.newPage();
    await entrar(page, VENDAS);
    await page.getByRole("link", { name: /Buscar produto, orçamento/ }).click();
    await page.waitForURL(/\/busca/);
    await page.getByRole("searchbox").fill("zz produto de teste");
    await page.getByRole("link", { name: /ZZ PRODUTO DE TESTE E2E/ }).waitFor();
    await print(page, "03-busca");
    ok("busca global encontra o produto");
    await page.getByRole("searchbox").fill("cliente que nao existe xyz");
    await page.getByText(/Nada encontrado/).waitFor();
    ok("busca sem resultado avisa");

    await page.goto(`${URL_BASE}/mais/notificacoes`);
    await page.getByRole("heading", { name: "Notificações no celular" }).waitFor();
    // O Chromium sem tela recusa notificações sempre; num celular de verdade aparece "Ativar neste aparelho".
    await page.getByText(/Ativar neste aparelho|foram bloqueadas para este site/).first().waitFor();
    assert.equal(await page.getByText("ainda não foram ligadas").count(), 0);
    ok("notificações configuradas no servidor e tela de ativação responde");
    await ctx.close();
  }

  await navegador.close();
  console.log(`\n${n} verificações ok`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
