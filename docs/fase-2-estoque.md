# Fase 2 — Estoque (entregue em 10/11/2026)

## O que tem
| Tela | Onde | Quem usa |
|---|---|---|
| **Lançar** entrada / saída / ajuste / transferência | Ficha do produto → Entrada, Saída ou Ajuste · Estoque → Lançar | Estoque, Gerente, Admin |
| **Em lote** (baixa ou entrada de uma nota inteira) | Estoque → Em lote | Estoque, Gerente, Admin |
| **Conferência do dia** ("abrir e fechar caixa") | Estoque → Conferência do dia | Todos veem; Estoque, Gerente e Admin conferem |
| **Inventário** (contagem física por marca) | Estoque → Inventário | Todos veem; Estoque, Gerente e Admin contam e finalizam |

## Regras
- **Entrada** sugere a marca preferida (PAM). **Saída** sugere a marca com mais saldo.
- **Entrada ou saída em 2 toques + digitar a quantidade:** Entrada/Saída → quantidade → Confirmar.
- **UN só aceita número inteiro.** M e MM aceitam fração (ex.: 2,5).
- **Saída que deixa uma marca negativa** pede confirmação explícita. Se a quantidade ou a marca mudar, pede de novo.
- **Ajuste e transferência exigem motivo.** Há botões de motivo rápido.
- **Transferência** tira de uma marca e põe em outra; o total não muda.
- **Lote é tudo ou nada:** se um item tiver erro, nada é gravado. A nota fiscal é obrigatória.
- **Conferência do dia:**
  - guarda quem conferiu, quando e quantos lançamentos havia;
  - lançamento feito depois da conferência aparece em destaque;
  - pode-se conferir de novo.
- **Inventário:**
  - vazio = não contado; 0 = contei e não tem;
  - só ajusta as marcas que foram contadas;
  - ao finalizar, gera um ajuste com motivo "Inventário #N: nome" para cada diferença;
  - não dá para finalizar duas vezes nem mudar a contagem depois.
- **Nenhum lançamento é apagado.** Para corrigir, faz-se um ajuste com motivo, e tudo fica na auditoria.

## Testes
- Banco: 79 verificações (`supabase/tests/`).
- Navegador:
  - `apps/web/e2e/fase2.cjs`: 13 verificações;
  - `apps/web/e2e/fluxo.cjs`: 14 verificações, para garantir que a Fase 1 não quebrou.

## Filtro por marca (13/11/2026)

- Na lista do Estoque há o seletor "Todas as marcas". Escolhendo uma, aparecem só os produtos que já tiveram entrada ou saída nessa marca (`buscar_estoque(..., marca_filtro)`, migração `20261113000025`).
- Com a marca escolhida, cada linha mostra o saldo da marca e os atalhos:
  - **Entrada** e **Saída** para quem lança estoque. Abrem o lançamento com a marca já marcada (`/estoque/lancar?...&marca=<id>`).
  - **Custo** para quem vê custo e edita cadastro (admin, gerente, vendas). Abre o valor do produto (`/estoque/<código>/ajustar#valor`).
- Teste: `e2e/estoque-marca.cjs`.

## Importar planilha do estoque (13/11/2026)

Tela **Estoque → Importar planilha** (`/estoque/importar`). Quem pode: Admin, Gerente e Estoque.

- A planilha traz a **contagem real**. O sistema ajusta até o saldo bater: gera `AJUSTE_ENTRADA`/`AJUSTE_SAIDA` com o motivo `Planilha do estoque: <arquivo>` (nunca troca o saldo direto). A diferença é calculada no banco na hora de gravar.
- Quantidade em branco = não contou (não mexe). `0` zera. Produto fora da planilha não muda.
- Colunas reconhecidas sozinhas (nomes mais comuns): código, descrição, marca, quantidade/qtd/contagem, custo/valor unit., unidade, categoria. O cabeçalho pode estar abaixo de um título. "SALDO NO SISTEMA" nunca é lido como quantidade.
- Casa o produto pelo código (também código original e SAP) ou pela descrição exata. Sem marca na linha: usa a única marca em que o produto tem lançamento; sem nenhuma, SEM MARCA; com mais de uma, recusa a linha.
- Custo (com IPI) e produto novo: só Admin e Gerente. Para o Estoque a coluna de custo é ignorada (com aviso) e produto não cadastrado é recusado.
- Passo 1 confere (não grava); passo 2 grava tudo ou nada (`importar_planilha_estoque`, migração `20261113000026`). A mesma planilha (mesmo arquivo, hash SHA-256) não entra duas vezes. Histórico em `importacoes_estoque`.
- Modelo para baixar (`/estoque/importar/modelo`): um produto por marca, com o saldo de hoje e a coluna "QUANTIDADE CONTADA" em branco.
- Testes: `packages/importacao/test/planilha-estoque.test.ts` e `e2e/estoque-importar.cjs`.

## Lista do estoque sem loading.tsx (13/11/2026)

Com `loading.tsx` no grupo `(lista)` do estoque, trocar filtro/busca abortava a navegação e a URL não mudava (os filtros pareciam não funcionar). A lista agora espera os dados dentro de um `<Suspense>` próprio (com o esqueleto), chaveado pelos filtros. Orçamentos e Pedidos não tinham o problema.

## Planilha de controle do Leandro (13/11/2026)

- A importação passou a ler **todas as abas** (uma por categoria), o cabeçalho **"DISCRIÇÃO"** e o formato ESTOQUE ATUAL + ENTRADA − SAÍDA = **TOTAL** (a contagem é o TOTAL). Linha-modelo sem nada em estoque/entrada/saída é ignorada.
- Produtos guardam em `apelidos` como aparecem na planilha (`"ABA::DESCRIÇÃO"`), e a conferência casa por aí primeiro (ex.: "VALVULA EURO -DN 50" das abas EURO 21 e EURO 23 são produtos diferentes). Marca "PAN" = PAM, "INAP" = INAPI. Descrição repetida com produto ativo e inativo: fica o ativo.
- Produto com saldo em mais de uma marca e planilha sem marca: se o total bate, conta como "já bate"; senão, recusa (não dá para saber a marca).
- Cadastrados 130 produtos das abas sem cor (ANEL JGS, TÊ FF, TÊ JGS, TÊ JGSF, TOCO, extremidades, JUNTA MECÂNICA) e 6 que faltavam nas abas verdes, com lançamento INICIAL (scripts em `supabase/dados/2026-11-13c/d_*`). Marca nova: VOLT.
