# Fase 4 — Pedidos

**Quem faz o quê**
- **Vendedores** (Vendas, Gerente, Admin) conduzem o pedido inteiro.
- **Estoque** (Leandro) só mexe no estoque. Na tela do pedido ele vê e comenta, e é avisado quando algo é reservado, enviado ou cancelado.
- **Financeiro** lança e marca os pagamentos, e é avisado quando o pedido é confirmado.

## Como o pedido anda
| Etapa | O que acontece |
|---|---|
| **Vendido** | O pedido nasce em "Aprovado (vendeu)" no orçamento. Os itens com produto do estoque já ficam **reservados** na marca com mais saldo disponível. |
| **Conferência** | Para cada item, o vendedor diz de onde ele sai: do estoque (escolhendo a marca), encomendar ou fabricar. |
| **Confirmado** | Só passa quando nenhum item está pendente. |
| **Pago** | Só passa quando a entrada (ou o pagamento à vista) foi marcada como recebida. As parcelas (de 3 a 12) ficam anotadas. |
| **Enviado** | Pede a NF e a transportadora e **dá baixa** no estoque reservado (saída com o motivo "Pedido nº X — cliente"). Depois disso o pedido não volta de etapa e não pode ser cancelado. |
| **Entregue** | Fim do pedido. |
| **Cancelado** | Pode ser feito antes do envio, com motivo. As reservas são liberadas. |

**Regras gerais**
- O pedido avança uma etapa de cada vez. Antes do envio, também pode voltar.
- **Disponível** = saldo − reservado. A ficha do produto no estoque mostra o que está reservado para pedidos.
- **Avisos:** o selo com o número aparece em "Pedidos" no menu. Cada aviso vai para o vendedor do pedido, o Gerente e o Admin (nunca para quem fez a ação).

## Testes
- **Banco:** `supabase/tests/05_pedidos.sql`, com 169 verificações no total.
- **Navegador:** `apps/web/e2e/fase4-pedidos.cjs`, com 14 verificações. Usa dados de teste que são apagados no fim.
