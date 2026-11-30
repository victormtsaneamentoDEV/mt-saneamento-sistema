-- JÁ APLICADA no banco em 30/11/2026 (arquivo criado depois, com o texto registrado em supabase_migrations).
-- As políticas *_escrever / config_admin eram FOR ALL e sobrepunham a de leitura no SELECT.
-- Mesmas regras, divididas em INSERT/UPDATE/DELETE. A leitura continua na política *_ler.

drop policy categorias_escrever on public.categorias;
create policy categorias_inserir on public.categorias for insert to authenticated
  with check (public.tem_papel('admin','gerente','vendas'));
create policy categorias_alterar on public.categorias for update to authenticated
  using (public.tem_papel('admin','gerente','vendas')) with check (public.tem_papel('admin','gerente','vendas'));
create policy categorias_apagar on public.categorias for delete to authenticated
  using (public.tem_papel('admin','gerente','vendas'));

drop policy config_admin on public.configuracoes;
create policy config_inserir on public.configuracoes for insert to authenticated
  with check (public.tem_papel('admin'));
create policy config_alterar on public.configuracoes for update to authenticated
  using (public.tem_papel('admin')) with check (public.tem_papel('admin'));
create policy config_apagar on public.configuracoes for delete to authenticated
  using (public.tem_papel('admin'));

drop policy marcas_escrever on public.marcas;
create policy marcas_inserir on public.marcas for insert to authenticated
  with check (public.tem_papel('admin','gerente'));
create policy marcas_alterar on public.marcas for update to authenticated
  using (public.tem_papel('admin','gerente')) with check (public.tem_papel('admin','gerente'));
create policy marcas_apagar on public.marcas for delete to authenticated
  using (public.tem_papel('admin','gerente'));

drop policy pagamentos_escrever on public.pedido_pagamentos;
create policy pagamentos_inserir on public.pedido_pagamentos for insert to authenticated
  with check (public.tem_papel('admin','gerente','vendas','financeiro'));
create policy pagamentos_alterar on public.pedido_pagamentos for update to authenticated
  using (public.tem_papel('admin','gerente','vendas','financeiro')) with check (public.tem_papel('admin','gerente','vendas','financeiro'));
create policy pagamentos_apagar on public.pedido_pagamentos for delete to authenticated
  using (public.tem_papel('admin','gerente','vendas','financeiro'));
