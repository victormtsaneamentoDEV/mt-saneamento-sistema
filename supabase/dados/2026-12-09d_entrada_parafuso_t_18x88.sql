-- JÁ APLICADO em 09/12/2026. Não rodar de novo.
-- Victor: "coloque no sistema PARAFUSO T POLIDO 18X88 330 UNIDADES". Produto já cadastrado (PARAFUSO T POLIDO 18-88,
-- sem lançamentos); marca FP PARAFUSOS como os outros T polidos. Saldo 0 → 330. Custo cadastrado R$ 6,80 (não mudou).
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo)
values ('dee5c776-554a-4296-84cc-e38cb6b8109d', (select id from public.marcas where nome = 'FP PARAFUSOS'), 'ENTRADA', 330,
        'Lançamento pedido pelo Victor (09/12/2026)');
