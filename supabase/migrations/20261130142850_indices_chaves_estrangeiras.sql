-- JÁ APLICADA no banco em 30/11/2026 (arquivo criado depois, com o texto registrado em supabase_migrations).
create index if not exists idx_compra_itens_marca_id on public.compra_itens (marca_id);
create index if not exists idx_compras_criado_por on public.compras (criado_por);
create index if not exists idx_importacoes_estoque_criado_por on public.importacoes_estoque (criado_por);
create index if not exists idx_licitacoes_status_por on public.licitacoes (status_por);
