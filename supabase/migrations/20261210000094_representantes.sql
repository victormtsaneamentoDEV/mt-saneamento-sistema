-- Representantes (Victor, 10/12/2026: "esse cara é um representante, às vezes a gente faz propostas pra ele e tem que
-- sair com as informações dele"): quando o orçamento tem representante, o PDF sai com o nome, celular e e-mail dele
-- no lugar do vendedor. O orçamento continua sendo do vendedor que fez (permissões, comissão e listas não mudam).
create table public.representantes (
  id bigint generated always as identity primary key,
  nome text not null,
  celular text,
  email text,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
create unique index representantes_nome_unico on public.representantes (upper(nome));
alter table public.representantes enable row level security;
create policy representantes_ver on public.representantes for select to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas', 'leitura'));
create policy representantes_criar on public.representantes for insert to authenticated
  with check (public.tem_papel('admin', 'gerente', 'vendas'));
create policy representantes_alterar on public.representantes for update to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas')) with check (public.tem_papel('admin', 'gerente', 'vendas'));
grant select, insert, update on public.representantes to authenticated;

alter table public.orcamentos add column representante_id bigint references public.representantes (id);

insert into public.representantes (nome, celular, email) values ('FERNANDO TREZA', '(11) 95106-5787', 'fernando@trezasaneamento.com.br');

-- Nova versão copia também o representante.
create or replace function public.nova_versao_orcamento(orc bigint)
returns bigint language plpgsql set search_path = public as $$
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
                                 frete_pct, despesas_pct, margem_por_grupo, margem_custo, representante_id)
  select vendedor_id, numero, versao + 1, coalesce(raiz_id, id), true, 'RASCUNHO', public.dia_cuiaba(now()), cliente_id, cliente_nome,
         cliente_documento, cliente_ie, entrega_local, entrega_endereco, entrega_cidade, entrega_uf, obra, contato, telefone, celular, email,
         finalidade, modalidade_custo, multiplicador, prazo_entrega, condicao_pagamento, frete, impostos, validade_dias, observacoes,
         cliente_contribuinte, encargos_no_preco, comissao, numero_proposta, frete_pct, despesas_pct, margem_por_grupo, margem_custo, representante_id
  from public.orcamentos where id = orc
  returning id into novo;
  perform set_config('mt.copiando_versao', '1', true);
  insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                      unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, desconto, preco_com_ipi, prazo_entrega_dias,
                                      entrega, multiplicador_antes_ajuste, junta_tipo,
                                      custo_jti, custo_jte)
  select novo, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao, unidade, quantidade,
         custo_com_ipi, aliquota_ipi, multiplicador, desconto, preco_com_ipi, prazo_entrega_dias, entrega, multiplicador_antes_ajuste, junta_tipo,
         custo_jti, custo_jte
  from public.orcamento_itens where orcamento_id = orc;
  update public.orcamento_itens n
     set junta_de_item_id = pn.id
    from public.orcamento_itens v
    join public.orcamento_itens pv on pv.id = v.junta_de_item_id
    join public.orcamento_itens pn on pn.orcamento_id = novo and pn.ordem = pv.ordem
   where v.orcamento_id = orc and n.orcamento_id = novo and n.ordem = v.ordem;
  perform set_config('mt.copiando_versao', '', true);
  return novo;
end $$;
