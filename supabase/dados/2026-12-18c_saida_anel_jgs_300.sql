-- JÁ APLICADO em 18/12/2026: Victor "da baixa em 39" anéis JGS DN 300 (marca CBI). Saldo 102 → 63.
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo)
select p.id, (select id from public.marcas where nome='CBI'), 'SAIDA', 39, 'Saída de 39 anéis JGS DN 300 pedida pelo Victor (18/12/2026)'
 from public.produtos p where p.codigo='300631' and p.excluido_em is null;
