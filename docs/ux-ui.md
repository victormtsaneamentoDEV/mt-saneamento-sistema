# Visual e usabilidade (novembro/2026)

Feito a partir do protótipo aprovado pelo Victor (6 telas: Início do vendedor, Pedido, Estoque do Leandro, componentes e as telas de Pedidos e Estoque no computador).

## Base
- **Cores:** azul MT `#13307f` como cor principal, fundo `#f4f6fa`, texto `#0f1b33`. Verde, âmbar e vermelho ficam só para situações, sempre acompanhados de texto. Há modo escuro próprio. Os tokens estão em `apps/web/src/app/globals.css`.
- **Barra de topo no celular:** marca, busca, avisos com contador e iniciais da pessoa.
- **Menu lateral no computador:** busca (tecla `/`), itens com Relatórios e a pessoa logada no rodapé.
- **Confirmações próprias:** `useConfirmar()` em `components/feedback.tsx`. Usa o `<dialog>` nativo, com foco preso dentro da janela e Esc fechando. Substituiu todos os `confirm()` e `prompt()` do navegador. O cancelamento de pedido pede o motivo dentro da própria janela.
- **Mensagens rápidas:** `useAvisar()` mostra sucessos que somem sozinhos. Erros ficam até a pessoa fechar.
- **Login:** faixa azul com a marca no computador.

## Telas
- **Início por papel:** saudação, ações rápidas e **"Sua vez"**, que vem da função `minhas_pendencias()` no banco (teste `supabase/tests/09_pendencias.sql`). O resumo do mês fica abaixo.

| Papel | Ações rápidas | "Sua vez" |
|---|---|---|
| Vendas | Novo orçamento, Ler código | Itens sem definir, pedidos atrasados, pedidos prontos para enviar, orçamentos enviados há 5 dias ou mais |
| Estoque | Entrada, Saída, Ler código, Em lote | Pedidos para separar, conferência do dia, saldos negativos |
| Financeiro | Contas a receber, Pedidos | Parcelas vencidas, entradas não recebidas |

- **Pedido:**
  - o cabeçalho mostra cliente, total e uma barra com as 6 etapas;
  - as abas (Itens · Pagamento · Entrega · Histórico) entram no lugar da rolagem longa;
  - o rodapé fica fixo, com o que falta e o botão da próxima etapa;
  - o envio pede NF e transportadora numa janela;
  - "Voltar etapa" e "Cancelar" ficam no menu "⋯";
  - itens pendentes já abrem com as opções.
- **Computador:**
  - **Estoque** vira uma tabela com saldo por marca, reservado, disponível, mínimo, situação e valor;
  - **Pedidos** vira uma tabela com o resumo do pedido escolhido ao lado.
  - No celular, as duas telas continuam em cartões.
