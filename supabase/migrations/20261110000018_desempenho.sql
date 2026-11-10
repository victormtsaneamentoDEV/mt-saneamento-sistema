-- Desempenho (alertas do Supabase), sem mudar nenhuma regra de acesso:
--  1) políticas usam (select auth.uid()): o usuário é calculado uma vez por consulta, não linha a linha;
--  2) índices nas chaves estrangeiras que não tinham (consultas e exclusões em cascata mais rápidas).

alter policy perfis_ler on public.perfis using (((id = (select auth.uid())) OR public.tem_papel(VARIADIC ARRAY['admin'::public.papel, 'gerente'::public.papel])));
alter policy movimentos_lancar on public.movimentos with check (public.tem_papel(VARIADIC ARRAY['admin'::public.papel, 'gerente'::public.papel, 'estoque'::public.papel]) AND (usuario_id = (select auth.uid())));
alter policy conferencias_inserir on public.conferencias_dia with check (public.tem_papel(VARIADIC ARRAY['admin'::public.papel, 'gerente'::public.papel, 'estoque'::public.papel]) AND (conferido_por = (select auth.uid())));
alter policy conferencias_alterar on public.conferencias_dia using (public.tem_papel(VARIADIC ARRAY['admin'::public.papel, 'gerente'::public.papel, 'estoque'::public.papel])) with check ((public.tem_papel(VARIADIC ARRAY['admin'::public.papel, 'gerente'::public.papel, 'estoque'::public.papel]) AND (conferido_por = (select auth.uid()))));
alter policy inventarios_criar on public.inventarios with check (public.tem_papel(VARIADIC ARRAY['admin'::public.papel, 'gerente'::public.papel, 'estoque'::public.papel]) AND (criado_por = (select auth.uid())) AND (status = 'ABERTO'::public.status_inventario));
alter policy contagens_escrever on public.inventario_contagens with check (public.tem_papel(VARIADIC ARRAY['admin'::public.papel, 'gerente'::public.papel, 'estoque'::public.papel]) AND public.inventario_aberto(inventario_id) AND (contado_por = (select auth.uid())));
alter policy contagens_alterar on public.inventario_contagens using ((public.tem_papel(VARIADIC ARRAY['admin'::public.papel, 'gerente'::public.papel, 'estoque'::public.papel]) AND public.inventario_aberto(inventario_id))) with check ((public.tem_papel(VARIADIC ARRAY['admin'::public.papel, 'gerente'::public.papel, 'estoque'::public.papel]) AND public.inventario_aberto(inventario_id) AND (contado_por = (select auth.uid()))));
alter policy orcamentos_criar on public.orcamentos with check (public.tem_papel(VARIADIC ARRAY['admin'::public.papel, 'gerente'::public.papel, 'vendas'::public.papel]) AND (vendedor_id = (select auth.uid())));
alter policy eventos_comentar on public.pedido_eventos with check ((public.papel_atual() IS NOT NULL) AND (tipo = 'COMENTARIO'::text) AND (usuario_id = (select auth.uid())));
alter policy notificacoes_minhas on public.notificacoes using (usuario_id = (select auth.uid()));
alter policy notificacoes_marcar on public.notificacoes using ((usuario_id = (select auth.uid()))) with check ((usuario_id = (select auth.uid())));
alter policy push_minhas on public.push_inscricoes using ((usuario_id = (select auth.uid()))) with check (((usuario_id = (select auth.uid())) AND (public.papel_atual() IS NOT NULL)));

create index if not exists idx_custos_marca_id on public.custos (marca_id);
create index if not exists idx_custos_usuario_id on public.custos (usuario_id);
create index if not exists idx_movimentos_marca_id on public.movimentos (marca_id);
create index if not exists idx_movimentos_usuario_id on public.movimentos (usuario_id);
create index if not exists idx_conferencias_dia_conferido_por on public.conferencias_dia (conferido_por);
create index if not exists idx_inventarios_categoria_id on public.inventarios (categoria_id);
create index if not exists idx_inventarios_criado_por on public.inventarios (criado_por);
create index if not exists idx_inventarios_finalizado_por on public.inventarios (finalizado_por);
create index if not exists idx_inventario_contagens_produto_id on public.inventario_contagens (produto_id);
create index if not exists idx_inventario_contagens_marca_id on public.inventario_contagens (marca_id);
create index if not exists idx_inventario_contagens_contado_por on public.inventario_contagens (contado_por);
create index if not exists idx_tabelas_preco_importada_por on public.tabelas_preco (importada_por);
create index if not exists idx_pedidos_vendedor_id on public.pedidos (vendedor_id);
create index if not exists idx_clientes_criado_por on public.clientes (criado_por);
create index if not exists idx_pedidos_cliente_id on public.pedidos (cliente_id);
create index if not exists idx_orcamentos_raiz_id on public.orcamentos (raiz_id);
create index if not exists idx_orcamento_itens_produto_id on public.orcamento_itens (produto_id);
create index if not exists idx_pedido_itens_produto_id on public.pedido_itens (produto_id);
create index if not exists idx_reservas_pedido_item_id on public.reservas (pedido_item_id);
create index if not exists idx_reservas_marca_id on public.reservas (marca_id);
create index if not exists idx_reservas_movimento_id on public.reservas (movimento_id);
create index if not exists idx_reservas_criado_por on public.reservas (criado_por);
create index if not exists idx_pedido_eventos_usuario_id on public.pedido_eventos (usuario_id);
create index if not exists idx_pedido_pagamentos_pedido_id on public.pedido_pagamentos (pedido_id);
create index if not exists idx_pedido_pagamentos_criado_por on public.pedido_pagamentos (criado_por);
create index if not exists idx_notificacoes_pedido_id on public.notificacoes (pedido_id);
create index if not exists idx_push_inscricoes_usuario_id on public.push_inscricoes (usuario_id);
