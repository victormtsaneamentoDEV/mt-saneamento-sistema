-- Menu "Mais" (Victor, 11/11/2026): importar tabela de preço (muda o custo de tudo) passa a ser só do Admin.
-- Consultar continua para quem vê custo; apagar já era só do Admin.
drop policy tabelas_importar on public.tabelas_preco;
create policy tabelas_importar on public.tabelas_preco for insert to authenticated
  with check (public.tem_papel('admin'));
drop policy tabelas_itens_importar on public.tabelas_preco_itens;
create policy tabelas_itens_importar on public.tabelas_preco_itens for insert to authenticated
  with check (public.tem_papel('admin'));
