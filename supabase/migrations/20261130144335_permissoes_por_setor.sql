-- JÁ APLICADA no banco em 30/11/2026 (arquivo criado depois, com o texto registrado em supabase_migrations).
-- Divisão de permissões por setor.

-- 1) Cadastro (produtos, categorias, custos): só admin e gerente
alter policy produtos_inserir   on public.produtos   with check (public.tem_papel('admin','gerente'));
alter policy produtos_alterar   on public.produtos   using (public.tem_papel('admin','gerente')) with check (public.tem_papel('admin','gerente'));
alter policy categorias_inserir on public.categorias with check (public.tem_papel('admin','gerente'));
alter policy categorias_alterar on public.categorias using (public.tem_papel('admin','gerente')) with check (public.tem_papel('admin','gerente'));
alter policy categorias_apagar  on public.categorias using (public.tem_papel('admin','gerente'));
alter policy custos_inserir     on public.custos     with check (public.tem_papel('admin','gerente'));

-- 2) Custos: leitura sai (relatório não vê custo)
alter policy custos_ler on public.custos using (public.tem_papel('admin','gerente','vendas'));

-- 3) Clientes: estoque não vê a carteira (pedidos já guardam o nome do cliente)
alter policy clientes_ler on public.clientes
  using (public.tem_papel('admin','gerente','vendas','financeiro','logistica','leitura'));

-- 4) Compras: logística e leitura não veem; só admin, gerente e estoque lançam
alter policy compras_ler      on public.compras      using (public.tem_papel('admin','gerente','vendas','estoque','financeiro'));
alter policy compra_itens_ler on public.compra_itens using (public.tem_papel('admin','gerente','vendas','estoque','financeiro'));
alter policy compras_criar      on public.compras      with check (public.tem_papel('admin','gerente','estoque'));
alter policy compras_alterar    on public.compras      using (public.tem_papel('admin','gerente','estoque')) with check (public.tem_papel('admin','gerente','estoque'));
alter policy compra_itens_criar on public.compra_itens with check (public.tem_papel('admin','gerente','estoque'));
alter policy compra_itens_alterar on public.compra_itens using (public.tem_papel('admin','gerente','estoque')) with check (public.tem_papel('admin','gerente','estoque'));

-- 5) Pagamentos: só financeiro (e admin/gerente) lançam
alter policy pagamentos_inserir on public.pedido_pagamentos with check (public.tem_papel('admin','gerente','financeiro'));
alter policy pagamentos_alterar on public.pedido_pagamentos using (public.tem_papel('admin','gerente','financeiro')) with check (public.tem_papel('admin','gerente','financeiro'));
alter policy pagamentos_apagar  on public.pedido_pagamentos using (public.tem_papel('admin','gerente','financeiro'));

-- 6) Orçamentos: vendedor vê só os seus; financeiro passa a ver
alter policy orcamentos_ler on public.orcamentos
  using (public.tem_papel('admin','gerente','financeiro','leitura')
         or (public.tem_papel('vendas') and vendedor_id = (select auth.uid())));
alter policy orc_itens_ler on public.orcamento_itens
  using (public.tem_papel('admin','gerente','financeiro','leitura')
         or (public.tem_papel('vendas') and exists (select 1 from public.orcamentos o
                                                    where o.id = orcamento_id and o.vendedor_id = (select auth.uid()))));

-- 7) Pedidos: vendedor vê só os seus; demais setores continuam vendo todos
alter policy pedidos_ler on public.pedidos
  using (public.papel_atual() is not null
         and (not public.tem_papel('vendas') or vendedor_id = (select auth.uid())));

-- 8) Logística: lança NF/transportadora/rastreio e marca Enviado/Entregue
do $$
declare d text;
begin
  select pg_get_functiondef('public.atualizar_dados_pedido(bigint,date,text,text,text)'::regprocedure) into d;
  if position('perform public.exigir_vendas();' in d) = 0 then raise exception 'atualizar_dados_pedido mudou; revisar'; end if;
  execute replace(d, 'perform public.exigir_vendas();',
    'if not public.tem_papel(''admin'', ''gerente'', ''vendas'', ''logistica'') then
    raise exception ''Só Vendas, Logística, Gerente ou Admin alteram dados do pedido.'' using errcode = ''insufficient_privilege'';
  end if;');

  select pg_get_functiondef('public.mudar_etapa_pedido(bigint,public.etapa_pedido,text,text,text,text)'::regprocedure) into d;
  if position('perform public.exigir_vendas();' in d) = 0 then raise exception 'mudar_etapa_pedido mudou; revisar'; end if;
  execute replace(d, 'perform public.exigir_vendas();',
    'if not (public.tem_papel(''admin'', ''gerente'', ''vendas'')
          or (public.tem_papel(''logistica'') and para in (''ENVIADO'', ''ENTREGUE''))) then
    raise exception ''Logística só marca o pedido como Enviado ou Entregue.'' using errcode = ''insufficient_privilege'';
  end if;');
end $$;
