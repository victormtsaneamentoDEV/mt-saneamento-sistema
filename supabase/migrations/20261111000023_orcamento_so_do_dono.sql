-- Orçamentos (Victor, 11/11/2026): todos que veem orçamentos continuam VENDO todos;
-- ALTERAR (itens, cabeçalho, status, nova versão, aprovar, apagar) só o vendedor dono — ou Gerente/Admin (Victor Araújo e Victor Monteiro).

create or replace function public.pode_mexer_orcamento(orc bigint)
returns boolean
language sql stable security definer set search_path = public as $$
  select public.tem_papel('admin', 'gerente')
      or (public.tem_papel('vendas') and exists (select 1 from public.orcamentos where id = orc and vendedor_id = auth.uid()))
$$;
revoke execute on function public.pode_mexer_orcamento(bigint) from public, anon;
grant execute on function public.pode_mexer_orcamento(bigint) to authenticated;

-- Cabeçalho/status: vendedor só no próprio; gerente/admin em todos. O dono não muda.
drop policy orcamentos_alterar on public.orcamentos;
create policy orcamentos_alterar on public.orcamentos for update to authenticated
  using (public.tem_papel('admin', 'gerente') or (public.tem_papel('vendas') and vendedor_id = (select auth.uid())))
  with check (public.tem_papel('admin', 'gerente') or (public.tem_papel('vendas') and vendedor_id = (select auth.uid())));

-- Criar: vendedor cria só no próprio nome; gerente/admin também criam a nova versão do orçamento de outro vendedor.
drop policy orcamentos_criar on public.orcamentos;
create policy orcamentos_criar on public.orcamentos for insert to authenticated
  with check (public.tem_papel('admin', 'gerente') or (public.tem_papel('vendas') and vendedor_id = (select auth.uid())));

-- Itens: mesma regra.
drop policy orc_itens_alterar on public.orcamento_itens;
create policy orc_itens_alterar on public.orcamento_itens for update to authenticated
  using (public.orcamento_editavel(orcamento_id) and public.pode_mexer_orcamento(orcamento_id))
  with check (public.orcamento_editavel(orcamento_id) and public.pode_mexer_orcamento(orcamento_id));
drop policy orc_itens_apagar on public.orcamento_itens;
create policy orc_itens_apagar on public.orcamento_itens for delete to authenticated
  using (public.orcamento_editavel(orcamento_id) and public.pode_mexer_orcamento(orcamento_id));
drop policy orc_itens_inserir on public.orcamento_itens;
create policy orc_itens_inserir on public.orcamento_itens for insert to authenticated
  with check (public.orcamento_editavel(orcamento_id) and public.pode_mexer_orcamento(orcamento_id));

-- Nova versão e aprovar: conferem o dono (apagar_orcamento já conferia).
CREATE OR REPLACE FUNCTION public.nova_versao_orcamento(orc bigint)
 RETURNS bigint
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  o public.orcamentos;
  novo bigint;
begin
  select * into o from public.orcamentos where id = orc;
  if not found then raise exception 'Orçamento não encontrado.' using errcode = 'no_data_found'; end if;
  if not o.atual then raise exception 'Só a versão atual pode ser revisada.' using errcode = 'invalid_parameter_value'; end if;
  if not public.pode_mexer_orcamento(orc) then
    raise exception 'Só quem fez o orçamento (ou Gerente/Admin) pode alterá-lo.' using errcode = 'insufficient_privilege';
  end if;
  perform pg_advisory_xact_lock(hashtext('orcamento-versao:' || coalesce(o.raiz_id, o.id)::text));
  update public.orcamentos set atual = false where id = orc;
  insert into public.orcamentos (vendedor_id, numero, versao, raiz_id, atual, status, emitido_em, cliente_id, cliente_nome, cliente_documento,
                                 cliente_ie, entrega_local, entrega_endereco, entrega_cidade, entrega_uf, obra, contato, telefone, celular, email,
                                 finalidade, modalidade_custo, multiplicador, prazo_entrega, condicao_pagamento, frete, impostos,
                                 validade_dias, observacoes)
  select vendedor_id, numero, versao + 1, coalesce(raiz_id, id), true, 'RASCUNHO', public.dia_cuiaba(now()), cliente_id, cliente_nome,
         cliente_documento, cliente_ie, entrega_local, entrega_endereco, entrega_cidade, entrega_uf, obra, contato, telefone, celular, email,
         finalidade, modalidade_custo, multiplicador, prazo_entrega, condicao_pagamento, frete, impostos, validade_dias, observacoes
  from public.orcamentos where id = orc
  returning id into novo;
  insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                      unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, desconto, preco_com_ipi, prazo_entrega_dias, entrega)
  select novo, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao, unidade, quantidade,
         custo_com_ipi, aliquota_ipi, multiplicador, desconto, preco_com_ipi, prazo_entrega_dias, entrega
  from public.orcamento_itens where orcamento_id = orc;
  return novo;
end $function$;

CREATE OR REPLACE FUNCTION public.aprovar_orcamento(orc bigint)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  o public.orcamentos;
  ped bigint;
  it record;
  novo_item bigint;
  reservado numeric;
  tot numeric;
  faltas integer := 0;
begin
  perform public.exigir_vendas();
  select * into o from public.orcamentos where id = orc for update;
  if not found then raise exception 'Orçamento não encontrado.' using errcode = 'no_data_found'; end if;
  if not o.atual then raise exception 'Só a versão atual pode ser aprovada.' using errcode = 'invalid_parameter_value'; end if;
  if not public.pode_mexer_orcamento(orc) then
    raise exception 'Só quem fez o orçamento (ou Gerente/Admin) pode aprová-lo.' using errcode = 'insufficient_privilege';
  end if;
  select id into ped from public.pedidos where orcamento_id = orc;
  if ped is not null then return ped; end if;
  if not exists (select 1 from public.orcamento_itens where orcamento_id = orc) then
    raise exception 'Orçamento sem itens não pode ser aprovado.' using errcode = 'invalid_parameter_value';
  end if;

  select coalesce(sum(round(preco_com_ipi * quantidade, 2)), 0) into tot from public.orcamento_itens where orcamento_id = orc;
  insert into public.pedidos (orcamento_id, vendedor_id, cliente_id, cliente_nome, total)
  values (orc, o.vendedor_id, o.cliente_id, o.cliente_nome, tot) returning id into ped;
  update public.orcamentos set status = 'APROVADO' where id = orc;  -- (o gatilho exige o pedido já criado)

  for it in select * from public.orcamento_itens where orcamento_id = orc order by ordem loop
    insert into public.pedido_itens (pedido_id, ordem, descricao, unidade, quantidade, produto_id, situacao)
    values (ped, it.ordem, it.descricao, it.unidade, it.quantidade, it.produto_id,
            case when it.origem = 'FABRICADO' then 'FABRICAR'::public.situacao_item_pedido else 'PENDENTE' end)
    returning id into novo_item;
    if it.produto_id is not null then
      reservado := public.reservar(novo_item, it.produto_id, it.quantidade);
      if reservado >= it.quantidade then
        update public.pedido_itens set situacao = 'ESTOQUE' where id = novo_item;
      else
        faltas := faltas + 1;
      end if;
    end if;
  end loop;

  insert into public.pedido_eventos (pedido_id, tipo, para, texto)
  values (ped, 'ETAPA', 'VENDIDO', format('Orçamento nº %s aprovado.%s', o.numero, case when faltas > 0 then format(' %s item(ns) sem saldo suficiente no estoque.', faltas) else '' end));
  perform public.notificar(ped,
    format('Novo pedido nº %s: %s (orçamento nº %s).%s', (select numero from public.pedidos where id = ped), coalesce(o.cliente_nome, 'sem cliente'), o.numero,
           case when exists (select 1 from public.reservas r join public.pedido_itens i on i.id = r.pedido_item_id where i.pedido_id = ped and r.status = 'ATIVA')
                then ' Itens reservados no estoque.' else '' end),
    exists (select 1 from public.reservas r join public.pedido_itens i on i.id = r.pedido_item_id where i.pedido_id = ped and r.status = 'ATIVA'));
  return ped;
end $function$;
