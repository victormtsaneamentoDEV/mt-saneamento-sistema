-- Victor, 27/11/2026: ao marcar JTI/JTE, o valor da junta entra NO PREÇO do item (não em linha separada).
-- custo_jti/custo_jte = quanto a junta somou no custo de UMA unidade do item (para tirar ao desmarcar).
alter table public.orcamento_itens add column if not exists custo_jti numeric(14, 4);
alter table public.orcamento_itens add column if not exists custo_jte numeric(14, 4);
notify pgrst, 'reload schema';
