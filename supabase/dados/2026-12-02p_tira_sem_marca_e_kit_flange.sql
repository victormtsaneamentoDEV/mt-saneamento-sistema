-- JÁ APLICADO em 02/12/2026. Não rodar de novo.
-- Victor: "tira da categoria esse kit flange e remove essa marca SEM MARCA".
-- KIT FLANGE: os 2 itens (já excluídos) saem da categoria e a categoria é apagada.
-- SEM MARCA: tem 681 lançamentos no histórico (não dá para apagar sem perder o histórico) e saldo 0 em tudo →
-- DESATIVADA (marcas.ativa = false): some dos seletores, filtros, lançamentos e da planilha de contagem.
begin;
update public.produtos set categoria_id = null
 where categoria_id = (select id from public.categorias where nome = 'KIT FLANGE') and excluido_em is not null;
delete from public.categorias where nome = 'KIT FLANGE' and not exists (select 1 from public.produtos p where p.categoria_id = categorias.id);
update public.marcas set ativa = false where nome = 'SEM MARCA';
commit;
