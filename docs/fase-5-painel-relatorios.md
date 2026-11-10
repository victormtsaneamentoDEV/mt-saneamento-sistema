# Fase 5 — Painel e relatórios

## Painel (tela Início)
Cada pessoa vê só o que o papel dela permite. As regras são as mesmas do banco, que confere tudo pela função `painel(mes)`.

| Bloco | Quem vê |
|---|---|
| Vendido no mês e vendas dos últimos 12 meses (pedidos, sem cancelados) | Admin, Gerente, Vendas, Leitura, Financeiro |
| Valor em estoque e valor por categoria | Quem vê custo (Admin, Gerente, Vendas, Leitura) |
| Orçamentos: em aberto, emitidos, aprovados e perdidos, taxa de aprovação dos últimos 90 dias | Admin, Gerente, Vendas, Leitura |
| Por vendedor no mês: vendido, pedidos e orçamentos | Admin, Gerente, Vendas, Leitura |
| A receber: em aberto, vencido e próximos 30 dias | Quem vê pagamentos |
| Pedidos por etapa e com entrega atrasada | Todos |
| Estoque: com saldo, para repor, zerados, negativos e unidades por categoria | Todos (sem R$ para o Estoque) |

- As setas no topo trocam o mês do painel.
- A taxa de aprovação é aprovados ÷ (aprovados + perdidos) dos últimos 90 dias.

## Relatórios (Mais → Relatórios)
Todos os relatórios saem em PDF (A4 deitado) e em Excel. No Excel, os números ficam como números e a planilha já vem com filtro.

| Relatório | Observações |
|---|---|
| Resumo geral | O painel em uma folha. |
| Estoque por categoria | Saldo por marca, mínimo, situação, custo e valor, com subtotal por categoria. Para o Estoque, sai sem custo e sem valor. |
| Compra sugerida | Lista os produtos com disponível ≤ mínimo, onde disponível = saldo − reservado. A sugestão de compra é 2 × mínimo − disponível; para UN, arredonda para cima. |
| Itens a encomendar e fabricar | Itens dos pedidos em andamento, até a etapa Pago. |
| Movimentações do estoque | Período escolhido, só entradas ou só saídas, e categoria. Agrupa por dia e mostra motivo, documento e quem lançou. |
| Inventário | Contado × sistema, com as diferenças. |
| Vendas por vendedor | Pedidos do período, com subtotal por vendedor. Liberado só para quem vê vendas. |
| Contas a receber | Mostra o que está vencido e depois o que vence, mês a mês. Liberado só para quem vê pagamentos. |

## Conferência
O total do painel bate com o total do relatório de estoque, no PDF e no Excel, e com a migração: **R$ 2.651.604,98 e 18.653 unidades** em 10/11/2026.

**Testes**
- Banco: `supabase/tests/06_painel.sql`.
- Unidade: `apps/web/test/relatorios.test.ts`.
- Navegador: `apps/web/e2e/fase5-painel.cjs`, com 11 verificações.
