# Sistema MT Saneamento

Estoque, orçamentos e pedidos da **MT Saneamento** (V E Gomes Araújo Ltda., Cuiabá-MT). É uma aplicação web que funciona no celular e no computador.

## Situação

| Fase | Situação |
|---|---|
| 0 — Planejamento | ✅ aprovado ([plano](docs/fase-0-planejamento.md), [decisões](docs/decisoes.md)) |
| Regras de negócio | ✅ `packages/regras`, 83 testes (inclui a proposta real Brasil Infra, centavo a centavo) |
| 1 — Base (login, papéis, catálogo, importação) | ✅ no ar em https://mt-saneamento-sistema.vercel.app |
| 2 — Estoque (entrada/saída, ajuste, transferência, lote, conferência do dia, inventário) | ✅ |
| 3 — Preços e orçamentos | ✅ tabelas PAM/Angolini, clientes, orçamento (numeração por vendedor, versões, apagar), tubo fabricado, importar lista, PDF no modelo único |
| 4 — Pedidos | ✅ vendedores conduzem as etapas; reserva ao aprovar, baixa ao enviar; pagamentos; avisos ([detalhes](docs/fase-4-pedidos.md)) |
| 5 — Painel e relatórios | ✅ painel por papel; 8 relatórios em PDF e Excel ([detalhes](docs/fase-5-painel-relatorios.md)) |
| 6 — Acabamento | ✅ app instalável, lançar sem internet, busca global, push, backup, guia rápido ([detalhes](docs/fase-6-acabamento.md), [guia do administrador](docs/guia-administrador.md)) |

## Estrutura

| Pasta | O que é |
|---|---|
| `docs/` | Documentação ([índice](docs/README.md)): plano, decisões, [segurança](docs/seguranca.md) e [LGPD](docs/lgpd.md) |
| `packages/regras/` | Regras de negócio em TypeScript: preço, IPI, arredondamento, numeração por vendedor, nomes de PDF, tubos fabricados, consumo da fabricação, parcelas, K7→K9, CNPJ, saldo por marca |
| `apps/web/` | Aplicativo (Next.js): cadastro, login, início, estoque, ficha do produto, pendências, usuários |
| `supabase/migrations/` | Banco de dados: tabelas, permissões por papel (RLS), saldo por marca, auditoria |
| `supabase/tests/` | Testes do banco (133 verificações: permissões, regras, estoque, tabelas de preço, clientes, orçamentos) |
| `packages/importacao/` | Importador idempotente da planilha do AppSheet + relatório de migração |
| `docs/migracao/` | Relatório da migração do estoque |
| `dados/` | Conferências dos dados de origem (ex.: tubos fabricados × tabela PAM) |
| `assets/` | Logotipos |

## Rodar os testes

```bash
npm install
npm test
```

Testes do banco (precisa de um PostgreSQL 16 local):

```bash
PGHOST=localhost PGUSER=postgres npm run test:banco
```

## Importar o estoque da planilha do AppSheet

```bash
npm run importar -w @mt-saneamento/importacao -- --estoque /caminho/ESTOQUE_MODELO_APPSHEET.xlsx --saida dados/saida
```

Gera `dados/saida/carga-estoque.sql` (pode rodar várias vezes sem duplicar) e `relatorio-migracao.md`.

## Tabelas de preço da PAM

O jeito normal é pelo site: **Mais → Tabelas de preço → Importar tabela** (arquivo `.xlsx` que a PAM manda).
Pela linha de comando (gera SQL idempotente):

```bash
npm run tabela -w @mt-saneamento/importacao -- --arquivo "TP GOMES ... CIF-MT 001-002.xlsx" --saida dados/saida/tabelas
```

## Rodar o aplicativo no computador

```bash
cp apps/web/.env.example apps/web/.env.local   # preencha com a URL e a chave pública do Supabase
npm run dev                                      # abre em http://localhost:3000
```

Testes no navegador, com dois usuários de teste já liberados (um Vendas e um Estoque):

```bash
cd apps/web
E2E_SENHA=... E2E_VENDAS=... E2E_ESTOQUE=... node e2e/fluxo.cjs   # Fase 1 (14 verificações)
E2E_SENHA=... E2E_VENDAS=... E2E_ESTOQUE=... node e2e/fase2.cjs   # Fase 2 (13 verificações)
E2E_SENHA=... E2E_VENDAS=... E2E_ESTOQUE=... E2E_TABELA_REAL=... E2E_TABELA_TESTE=... node e2e/fase3-tabelas.cjs   # Tabelas (9)
E2E_SENHA=... E2E_VENDAS=... E2E_ESTOQUE=... node e2e/fase3-orcamento.cjs   # Orçamento + PDF (13)
E2E_SENHA=... E2E_VENDAS=... E2E_LISTA=lista.xlsx node e2e/fase3-extras.cjs   # Tubo fabricado, importar lista, apagar (7)
E2E_SENHA=... E2E_VENDAS=... E2E_ESTOQUE=... node e2e/fase4-pedidos.cjs   # Pedidos (14)
E2E_SENHA=... E2E_VENDAS=... E2E_ESTOQUE=... node e2e/fase5-painel.cjs    # Painel e relatórios (11)
E2E_SENHA=... E2E_VENDAS=... E2E_ESTOQUE=... node e2e/fase6.cjs           # Sem internet, busca, notificações
```

O `fase2.cjs` precisa de um produto de teste `ZZ-TESTE-E2E-1` (UN, sem movimentos). Lançamentos de estoque
não podem ser apagados pelo sistema; para remover os dados de teste é preciso acesso de dono do banco.

## Contas que o Victor precisa criar (Fase 1)

Crie as duas contas com o e-mail da empresa. Assim você fica como dono.

1. **Supabase** (banco de dados e login): https://supabase.com
   1. Entre em "Start your project" e faça login com o GitHub `victormtsaneamentoDEV`.
   2. Crie o projeto `mt-saneamento`, região **South America (São Paulo)**, plano Free.
   3. Guarde a senha do banco num lugar seguro. **Não mande a senha no chat.**
2. **Vercel** (hospedagem do site): https://vercel.com
   1. Faça login com o mesmo GitHub, plano Hobby (gratuito).
   2. Ainda não precisa importar o projeto.

## No ar

- Site: https://mt-saneamento-sistema.vercel.app (Vercel, publica sozinho a cada envio para a `main`).
- Supabase Auth: `site_url` e URLs de retorno apontam para o site (e `localhost:3000` para desenvolvimento).

## Banco no Supabase

- Projeto: `azkduneeqffzofbqwiki` (região **sa-east-1, São Paulo**). O projeto antigo `bztivlxwleyxmiwrnbuc` (us-west-2) foi substituído e pode ser apagado.
- Migrações aplicadas: `20261110000001_base` e `20261110000002_endurecer_funcoes`.
- Carga do estoque: 538 produtos, 293 movimentos e 327 custos. A carga foi rodada 2 vezes sem duplicar nada.
- Conferido no Supabase:
  - estoque inicial = 17.296 un., igual ao painel do AppSheet;
  - saldo real = 18.653 un. e R$ 2.651.604,98.
- O verificador de segurança do Supabase mostra só 2 avisos, e eles são intencionais:
  - `papel_atual()` e `tem_papel()` precisam ser chamáveis por usuário logado, porque as permissões (RLS) dependem delas;
  - cada uma devolve só o papel de quem chamou.

Para rodar SQL ou aplicar migrações, use `scripts/supabase-sql.sh` (veja o cabeçalho do script).
