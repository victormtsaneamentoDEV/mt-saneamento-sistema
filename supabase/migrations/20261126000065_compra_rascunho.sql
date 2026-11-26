-- Pedido de compra em RASCUNHO (Victor, 26/11/2026: "coloque como rascunho para eu analisar e depois confirmar").
-- Rascunho não conta como "a caminho" (a view compras_a_caminho só olha PEDIDO/PARCIAL), não tem número e não recebe.
-- confirmar_compra: RASCUNHO → PEDIDO e dá o número do pedido (mantém o desconto gravado no rascunho).
alter type public.status_compra add value if not exists 'RASCUNHO' before 'PEDIDO';
