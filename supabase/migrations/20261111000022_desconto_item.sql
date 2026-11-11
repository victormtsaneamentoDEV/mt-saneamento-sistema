-- Desconto por item (Victor, 11/11/2026): no máximo 5%, escolhido numa lista (0%, 1%, 2%, 3%, 4%, 5%).
--   preço com IPI = ARRED.PARA.CIMA(custo com IPI × multiplicador × (1 − desconto))
-- O banco recusa desconto acima de 5% e preço fora da regra.

alter table public.orcamento_itens
  add column desconto numeric(5, 4) not null default 0
  constraint desconto_ate_5 check (desconto >= 0 and desconto <= 0.05);

alter table public.orcamento_itens drop constraint preco_regra;
alter table public.orcamento_itens
  add constraint preco_regra check (preco_com_ipi = ceil(round(custo_com_ipi * multiplicador * (1 - desconto), 4)));

-- Nova versão copia também o desconto (senão o preço copiado ficaria fora da regra).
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
                                      unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, desconto, preco_com_ipi, prazo_entrega_dias, entrega)
  select novo, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao, unidade, quantidade,
         custo_com_ipi, aliquota_ipi, multiplicador, desconto, preco_com_ipi, prazo_entrega_dias, entrega
  from public.orcamento_itens where orcamento_id = orc;
  return novo;
end $$;
