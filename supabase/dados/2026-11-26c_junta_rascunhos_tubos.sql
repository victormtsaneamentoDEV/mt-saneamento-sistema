-- JÁ APLICADO em 26/11/2026. Não rodar de novo.
-- Victor: "pode juntar os 2 pedidos" → os itens do rascunho 28 (esgoto) passam para o 27 (água), depois dos de água;
-- o 28 (rascunho, sem número nem recebimento) é apagado. Valores mantidos: pedido 25%; esgoto com desconto do item
-- 30% (ou o próprio que já tinha, ex.: esgoto 150).
begin;
update public.compra_itens i
   set compra_id = 27,
       ordem = 5 + i.ordem,
       desconto = coalesce(i.desconto, 0.30)
 where i.compra_id = 28 and exists (select 1 from public.compras c where c.id = 28 and c.status = 'RASCUNHO');
delete from public.compras c where c.id = 28 and c.status = 'RASCUNHO'
   and not exists (select 1 from public.compra_itens i where i.compra_id = 28);
update public.compras set observacoes = 'Tubos ponta-bolsa ÁGUA e ESGOTO (rascunho para analisar — papel do Victor, 26/11/2026). Desconto: água 25%, esgoto 30% (por item).'
 where id = 27;
commit;
