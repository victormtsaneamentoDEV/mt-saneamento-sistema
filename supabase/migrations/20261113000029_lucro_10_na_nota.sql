-- Lucro líquido fixo de 10% da nota (Victor, 13/11/2026: "sempre a % de valor da nota de lucro tem que ser 10%").
--
-- Nos orçamentos com encargos_no_preco:
--   preço = custo × multiplicador × (1 − desconto) ÷ (1 − encargos), com encargos incluindo o LUCRO (meta_lucro, 10%)
--   e multiplicador 1 em todo item (só muda à mão, para cobrar mais num item). Desconto continua e reduz o lucro.
-- Orçamentos sem a chave (anteriores a 13/11) não mudam.

create or replace function public.item_aplicar_difal() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  o public.orcamentos;
  cfg jsonb;
  e numeric := 0;
begin
  select * into o from public.orcamentos where id = new.orcamento_id;
  new.difal := coalesce(public.difal_orcamento(o.cliente_contribuinte, o.entrega_uf), 0);
  e := new.difal;
  if o.encargos_no_preco then
    -- Item novo nasce com multiplicador 1 (o lucro já está nos encargos). Cópia de versão mantém o que veio.
    if tg_op = 'INSERT' and coalesce(current_setting('mt.copiando_versao', true), '') <> '1' then
      new.multiplicador := 1;
    end if;
    select valor into cfg from public.configuracoes where chave = 'resultado_liquido';
    cfg := coalesce(cfg, '{}'::jsonb);
    e := e
      + coalesce((cfg ->> 'pis')::numeric, 0.0065)
      + coalesce((cfg ->> 'cofins')::numeric, 0.03)
      + coalesce((cfg ->> 'icms')::numeric, 0.12) * (1 - coalesce((cfg ->> 'reducao_icms')::numeric, 0.75))
      + public.ipi_venda_item(new.descricao, cfg)
      + coalesce((cfg ->> 'despesas')::numeric, 0.10)
      + case when coalesce(o.frete, '') ~* '^\s*CIF' then coalesce((cfg ->> 'frete_cif')::numeric, 0.10) else 0 end
      + coalesce((cfg ->> 'meta_lucro')::numeric, 0.10);
  end if;
  new.encargos := round(e, 4);
  new.preco_com_ipi := ceil(round(new.custo_com_ipi * new.multiplicador * (1 - new.desconto) / (1 - new.encargos), 4));
  return new;
end $$;

-- Ligar a chave: todos os itens vão para multiplicador 1. Desligar: voltam ao multiplicador padrão do orçamento.
create or replace function public.orcamento_reaplicar_difal() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if new.encargos_no_preco is distinct from old.encargos_no_preco then
    update public.orcamento_itens
       set multiplicador = case when new.encargos_no_preco then 1 else new.multiplicador end
     where orcamento_id = new.id;
  elsif (new.cliente_contribuinte, new.entrega_uf, new.frete)
        is distinct from (old.cliente_contribuinte, old.entrega_uf, old.frete) then
    update public.orcamento_itens set encargos = encargos where orcamento_id = new.id;  -- o gatilho do item recalcula
  end if;
  return null;
end $$;

alter table public.orcamento_itens drop constraint orcamento_itens_encargos_check;
alter table public.orcamento_itens add constraint orcamento_itens_encargos_check check (encargos >= 0 and encargos < 0.9);

-- Nova versão: marca a cópia para o gatilho não trocar o multiplicador dos itens.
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
                                 validade_dias, observacoes, cliente_contribuinte, encargos_no_preco)
  select vendedor_id, numero, versao + 1, coalesce(raiz_id, id), true, 'RASCUNHO', public.dia_cuiaba(now()), cliente_id, cliente_nome,
         cliente_documento, cliente_ie, entrega_local, entrega_endereco, entrega_cidade, entrega_uf, obra, contato, telefone, celular, email,
         finalidade, modalidade_custo, multiplicador, prazo_entrega, condicao_pagamento, frete, impostos, validade_dias, observacoes, cliente_contribuinte, encargos_no_preco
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
