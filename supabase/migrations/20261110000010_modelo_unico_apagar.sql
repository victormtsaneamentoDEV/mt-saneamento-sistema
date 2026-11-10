-- =============================================================================
-- Modelo de proposta único (Google Sheets "Modelo de Proposta"), campo OBRA, entrega em texto
-- ("IMEDIATO" ou dias) e apagar orçamento feito errado.
-- =============================================================================

-- 1) Campo OBRA no cabeçalho.
alter table public.orcamentos add column obra text;

-- 2) Entrega do item em texto ("IMEDIATO", "10", "15 DIAS"…). Migra o que havia em dias.
alter table public.orcamento_itens add column entrega text check (entrega is null or length(trim(entrega)) between 1 and 20);
update public.orcamento_itens set entrega = prazo_entrega_dias::text where prazo_entrega_dias is not null and entrega is null;

-- 3) Um modelo só para todos (o que muda é o vendedor, pelo login).
update public.perfis set proposta_modelo = 'MT_COMPLETO' where proposta_modelo <> 'MT_COMPLETO';

-- 4) Nova versão passa a copiar OBRA e ENTREGA.
create or replace function public.nova_versao_orcamento(orc bigint)
returns bigint
language plpgsql security invoker set search_path = public as $$
declare
  o public.orcamentos;
  novo bigint;
begin
  select * into o from public.orcamentos where id = orc;
  if not found then raise exception 'Orçamento não encontrado.' using errcode = 'no_data_found'; end if;
  if not o.atual then raise exception 'Só a versão atual pode ser revisada.' using errcode = 'invalid_parameter_value'; end if;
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
                                      unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, prazo_entrega_dias, entrega)
  select novo, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao, unidade, quantidade,
         custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, prazo_entrega_dias, entrega
  from public.orcamento_itens where orcamento_id = orc;
  return novo;
end $$;

-- 5) Apagar orçamento feito errado: apaga a proposta inteira (todas as versões e itens).
--    Só se nenhuma versão foi APROVADA, e só o vendedor dono, o Gerente ou o Admin.
--    A auditoria guarda o que foi apagado (antes/depois) e quem apagou.
-- SECURITY DEFINER porque as versões antigas não deixam apagar itens (RLS); as permissões são conferidas aqui dentro.
create or replace function public.apagar_orcamento(orc bigint)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  o public.orcamentos;
  ids bigint[];
  n integer;
begin
  if not public.tem_papel('admin', 'gerente', 'vendas') then
    raise exception 'Acesso negado' using errcode = 'insufficient_privilege';
  end if;
  select * into o from public.orcamentos where id = orc;
  if not found then raise exception 'Orçamento não encontrado.' using errcode = 'no_data_found'; end if;
  if not (public.tem_papel('admin', 'gerente') or o.vendedor_id = auth.uid()) then
    raise exception 'Só quem fez o orçamento (ou Gerente/Admin) pode apagar.' using errcode = 'insufficient_privilege';
  end if;
  select array_agg(id) into ids from public.orcamentos where coalesce(raiz_id, id) = coalesce(o.raiz_id, o.id);
  if exists (select 1 from public.orcamentos where id = any (ids) and status = 'APROVADO') then
    raise exception 'Orçamento aprovado não pode ser apagado (marque como cancelado).' using errcode = 'invalid_parameter_value';
  end if;
  -- A auditoria registra cada item e versão apagados (com os dados de antes) e quem apagou.
  delete from public.orcamento_itens where orcamento_id = any (ids);
  delete from public.orcamentos where id = any (ids);
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.apagar_orcamento(bigint) from public, anon;
grant execute on function public.apagar_orcamento(bigint) to authenticated;
