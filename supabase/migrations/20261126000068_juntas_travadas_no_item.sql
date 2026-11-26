-- Junta travada interna/externa (JTI/JTE) marcável nos itens com bolsa (Victor, 26/11/2026). A junta é uma linha
-- separada do orçamento ligada ao item da bolsa: junta_de_item_id (apaga junto com o item) e junta_tipo.
alter table public.orcamento_itens add column if not exists junta_de_item_id bigint references public.orcamento_itens (id) on delete cascade;
alter table public.orcamento_itens add column if not exists junta_tipo text check (junta_tipo is null or junta_tipo in ('JTI', 'JTE'));
create index if not exists orcamento_itens_junta_idx on public.orcamento_itens (junta_de_item_id) where junta_de_item_id is not null;

-- Nova versão: copia também frete/despesas do orçamento (faltavam), o "começo" do Editar total e a ligação das juntas.
create or replace function public.nova_versao_orcamento(orc bigint)
 returns bigint language plpgsql set search_path to 'public'
as $function$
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
                                 validade_dias, observacoes, cliente_contribuinte, encargos_no_preco, comissao, numero_proposta,
                                 frete_pct, despesas_pct)
  select vendedor_id, numero, versao + 1, coalesce(raiz_id, id), true, 'RASCUNHO', public.dia_cuiaba(now()), cliente_id, cliente_nome,
         cliente_documento, cliente_ie, entrega_local, entrega_endereco, entrega_cidade, entrega_uf, obra, contato, telefone, celular, email,
         finalidade, modalidade_custo, multiplicador, prazo_entrega, condicao_pagamento, frete, impostos, validade_dias, observacoes,
         cliente_contribuinte, encargos_no_preco, comissao, numero_proposta, frete_pct, despesas_pct
  from public.orcamentos where id = orc
  returning id into novo;
  perform set_config('mt.copiando_versao', '1', true);  -- itens copiados mantêm o multiplicador
  insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                      unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, desconto, preco_com_ipi, prazo_entrega_dias,
                                      entrega, multiplicador_antes_ajuste, junta_tipo)
  select novo, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao, unidade, quantidade,
         custo_com_ipi, aliquota_ipi, multiplicador, desconto, preco_com_ipi, prazo_entrega_dias, entrega, multiplicador_antes_ajuste, junta_tipo
  from public.orcamento_itens where orcamento_id = orc;
  -- Liga as juntas ao item da bolsa da versão nova (pela ordem).
  update public.orcamento_itens n
     set junta_de_item_id = pn.id
    from public.orcamento_itens v
    join public.orcamento_itens pv on pv.id = v.junta_de_item_id
    join public.orcamento_itens pn on pn.orcamento_id = novo and pn.ordem = pv.ordem
   where v.orcamento_id = orc and n.orcamento_id = novo and n.ordem = v.ordem;
  perform set_config('mt.copiando_versao', '', true);
  return novo;
end $function$;

notify pgrst, 'reload schema';
