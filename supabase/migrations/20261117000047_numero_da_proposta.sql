-- Nº da proposta escolhido pelo vendedor (Victor, 17/11/2026: "tire esse v2 da proposta e deixe a opção da gente
-- colocar o Nº"). Vazio → sai o número do sistema; preenchido → sai o que foi escrito. A revisão não aparece mais
-- no PDF ("-R1") nem ao lado do número; o histórico de versões continua na tela do orçamento.
alter table public.orcamentos add column if not exists numero_proposta text;

drop view public.orcamentos_resumo;
create view public.orcamentos_resumo with (security_invoker = true) as
select o.*, coalesce(t.total, 0) as total, coalesce(t.itens, 0) as qtd_itens,
       (select coalesce(p.proposta_nome, p.nome) from public.perfis p where p.id = o.vendedor_id) as vendedor_nome_perfil
from public.orcamentos o
left join lateral (
  select sum(round(i.preco_com_ipi * i.quantidade, 2)) as total, count(*) as itens
  from public.orcamento_itens i where i.orcamento_id = o.id
) t on true;
revoke all on public.orcamentos_resumo from anon;
grant select on public.orcamentos_resumo to authenticated;

create or replace function public.nova_versao_orcamento(orc bigint)
 returns bigint
 language plpgsql
 set search_path to 'public'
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
                                 validade_dias, observacoes, cliente_contribuinte, encargos_no_preco, comissao, numero_proposta)
  select vendedor_id, numero, versao + 1, coalesce(raiz_id, id), true, 'RASCUNHO', public.dia_cuiaba(now()), cliente_id, cliente_nome,
         cliente_documento, cliente_ie, entrega_local, entrega_endereco, entrega_cidade, entrega_uf, obra, contato, telefone, celular, email,
         finalidade, modalidade_custo, multiplicador, prazo_entrega, condicao_pagamento, frete, impostos, validade_dias, observacoes, cliente_contribuinte, encargos_no_preco, comissao, numero_proposta
  from public.orcamentos where id = orc
  returning id into novo;
  perform set_config('mt.copiando_versao', '1', true);  -- itens copiados mantêm o multiplicador
  insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                      unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, desconto, preco_com_ipi, prazo_entrega_dias, entrega)
  select novo, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao, unidade, quantidade,
         custo_com_ipi, aliquota_ipi, multiplicador, desconto, preco_com_ipi, prazo_entrega_dias, entrega
  from public.orcamento_itens where orcamento_id = orc;
  perform set_config('mt.copiando_versao', '', true);
  return novo;
end $function$;

notify pgrst, 'reload schema';
