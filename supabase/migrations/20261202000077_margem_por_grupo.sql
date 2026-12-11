-- Preço = custo + margem do grupo (Marco/Victor, 02/12/2026: "válvulas +60%, conexão +55%, tubos +50%, defofo +60%";
-- "neste e deixe como padrão para todos").
-- Orçamentos NOVOS (orcamentos.margem_por_grupo = true): todo item novo entra com preço = custo × fator do grupo
-- (o multiplicador do item vira fator × (1 − encargos)); impostos, frete, despesas e DIFAL continuam calculados (quadro
-- Resultado líquido), mas mudar frete/despesas/UF/contribuinte NÃO muda mais o preço: só o lucro.
-- Orçamentos já feitos ficam como estavam (margem_por_grupo = false): "os que estão feitos não mexe".
-- "Editar total", "Editar valor", multiplicador à mão e "Voltar ao começo" continuam iguais.

insert into public.configuracoes (chave, valor, descricao)
values ('margem_padrao', '{"valvulas": 1.60, "conexoes": 1.55, "tubos": 1.50, "defofo": 1.60}'::jsonb,
        'Preço = custo × fator por grupo nos orçamentos novos (válvulas, conexões, tubos, DeFoFo)')
on conflict (chave) do nothing;

alter table public.orcamentos add column if not exists margem_por_grupo boolean not null default false;
comment on column public.orcamentos.margem_por_grupo is
  'true = preço do item novo = custo × fator do grupo (configuracoes.margem_padrao) e o preço não muda com frete/despesas';
update public.orcamentos set margem_por_grupo = true where id = 502; -- HRC: já está com custo × fator

-- Grupo do item pela descrição: DeFoFo (PVC) / válvulas / tubos / conexões (o resto).
create or replace function public.fator_margem_item(descricao text, cfg jsonb)
returns numeric language sql stable set search_path = public as $$
  select case
    when d ~ 'defofo' and d !~ 'gibault' then coalesce((cfg ->> 'defofo')::numeric, 1.60)
    when d ~ '^(val|vbw|bo vbw|rsgv|vent|registro|reg\M)' then coalesce((cfg ->> 'valvulas')::numeric, 1.60)
    when d ~ '^(tubo|toco)' then coalesce((cfg ->> 'tubos')::numeric, 1.50)
    else coalesce((cfg ->> 'conexoes')::numeric, 1.55)
  end
  from (select public.normalizar(trim(descricao)) d) x
$$;

-- Mesmo cálculo de antes + margem por grupo no INSERT e "manter preço" quando o orçamento muda frete/despesas/UF.
create or replace function public.item_aplicar_difal()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  o public.orcamentos; cfg jsonb; ipi_v numeric; ipi_c numeric; t numeric; k numeric; pc numeric; ir numeric; x numeric; den numeric;
  juntas numeric := coalesce(new.custo_jti, 0) + coalesce(new.custo_jte, 0);
  copiando boolean := coalesce(current_setting('mt.copiando_versao', true), '') = '1';
begin
  select * into o from public.orcamentos where id = new.orcamento_id;
  new.difal := public.difal_orcamento(o.cliente_contribuinte, o.entrega_uf);
  if not o.encargos_no_preco then
    new.encargos := 0;
    new.preco_com_ipi := ceil(round(new.custo_com_ipi * new.multiplicador * (1 - new.desconto) + juntas, 4));
    return new;
  end if;
  if tg_op = 'INSERT' and not copiando then
    new.multiplicador := 1;
  end if;
  select valor into cfg from public.configuracoes where chave = 'resultado_liquido';
  cfg := coalesce(cfg, '{}'::jsonb);
  ipi_v := public.ipi_venda_item(new.descricao, cfg);
  ipi_c := coalesce(new.aliquota_ipi, 0);
  t := case when 'ICMS' = any(o.impostos_removidos) then 0 else public.icms_venda_item_uf(new.descricao, cfg, o.entrega_uf) end;
  k := case when o.cliente_contribuinte is true then 1 else 1 + ipi_v end;
  pc := case when 'PIS' = any(o.impostos_removidos) then 0 else coalesce((cfg ->> 'pis')::numeric, 0.0065) end
      + case when 'COFINS' = any(o.impostos_removidos) then 0 else coalesce((cfg ->> 'cofins')::numeric, 0.03) end;
  ir := case when 'IRPJ_CSLL' = any(o.impostos_removidos) then 0 else coalesce((cfg ->> 'irpj_csll')::numeric, 0) end;
  x := coalesce(o.despesas_pct, (cfg ->> 'despesas')::numeric, 0.10)
     + case when coalesce(o.frete, '') ~* '^\s*CIF' then coalesce(o.frete_pct, (cfg ->> 'frete_cif')::numeric, 0.10) else 0 end
     + coalesce((cfg ->> 'meta_lucro')::numeric, 0.10)
     + coalesce(o.comissao, 0)
     + new.difal;
  den := 1 - t * k - pc * (1 - t * k) - ir - x * (1 + ipi_v);
  if den <= 0.05 then
    raise exception 'Encargos acima de 95%% do preço: confira frete, despesas e comissão.';
  end if;
  new.encargos := round(1 - den * (1 + ipi_c) / (1 + ipi_v), 10);
  if o.margem_por_grupo then
    if (tg_op = 'INSERT' and not copiando) or coalesce(current_setting('mt.aplicar_margem', true), '') = '1' then
      new.multiplicador := round(public.fator_margem_item(new.descricao,
                             (select valor from public.configuracoes where chave = 'margem_padrao')) * (1 - new.encargos), 10);
    elsif tg_op = 'UPDATE' and coalesce(current_setting('mt.manter_preco', true), '') = '1'
          and new.multiplicador = old.multiplicador and old.encargos < 1 then
      new.multiplicador := round(old.multiplicador * (1 - new.encargos) / (1 - old.encargos), 10);
    end if;
  end if;
  new.preco_com_ipi := ceil(round(new.custo_com_ipi * new.multiplicador * (1 - new.desconto) / (1 - new.encargos) + juntas, 4));
  return new;
end $$;
revoke execute on function public.item_aplicar_difal() from public, anon, authenticated;

create or replace function public.orcamento_reaplicar_difal()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.encargos_no_preco is distinct from old.encargos_no_preco then
    if new.encargos_no_preco and new.margem_por_grupo then
      perform set_config('mt.aplicar_margem', '1', true);
      update public.orcamento_itens set encargos = encargos where orcamento_id = new.id;
      perform set_config('mt.aplicar_margem', '', true);
    else
      update public.orcamento_itens set multiplicador = case when new.encargos_no_preco then 1 else new.multiplicador end
       where orcamento_id = new.id;
    end if;
  elsif (new.cliente_contribuinte, new.entrega_uf, new.frete, new.comissao, new.frete_pct, new.despesas_pct, new.impostos_removidos)
        is distinct from (old.cliente_contribuinte, old.entrega_uf, old.frete, old.comissao, old.frete_pct, old.despesas_pct, old.impostos_removidos) then
    perform set_config('mt.manter_preco', case when new.margem_por_grupo then '1' else '' end, true);
    update public.orcamento_itens set encargos = encargos where orcamento_id = new.id;
    perform set_config('mt.manter_preco', '', true);
  end if;
  return null;
end $$;

-- Orçamento novo já nasce com a margem por grupo.
create or replace function public.criar_orcamento(cliente bigint default null::bigint)
returns bigint language plpgsql set search_path = public as $$
declare
  novo bigint;
  c public.clientes;
begin
  perform pg_advisory_xact_lock(hashtext('orcamento:' || auth.uid()::text));
  if cliente is not null then
    select * into c from public.clientes where id = cliente;
  end if;
  insert into public.orcamentos (vendedor_id, numero, cliente_id, cliente_nome, cliente_documento, cliente_ie,
                                 entrega_endereco, entrega_cidade, entrega_uf, contato, telefone, celular, email,
                                 multiplicador, cliente_contribuinte, margem_por_grupo)
  values (auth.uid(), public.proximo_numero_proposta(auth.uid()), c.id, c.razao_social, c.documento, c.ie,
          c.endereco, c.cidade, c.uf, c.contato, c.telefone, c.celular, c.email,
          coalesce((select (valor #>> '{}')::numeric from public.configuracoes where chave = 'multiplicador_padrao'), 1.6),
          c.contribuinte_icms, true)
  returning id into novo;
  update public.orcamentos set raiz_id = novo where id = novo;
  return novo;
end $$;

-- Nova versão copia a margem por grupo.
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
                                 frete_pct, despesas_pct, margem_por_grupo)
  select vendedor_id, numero, versao + 1, coalesce(raiz_id, id), true, 'RASCUNHO', public.dia_cuiaba(now()), cliente_id, cliente_nome,
         cliente_documento, cliente_ie, entrega_local, entrega_endereco, entrega_cidade, entrega_uf, obra, contato, telefone, celular, email,
         finalidade, modalidade_custo, multiplicador, prazo_entrega, condicao_pagamento, frete, impostos, validade_dias, observacoes,
         cliente_contribuinte, encargos_no_preco, comissao, numero_proposta, frete_pct, despesas_pct, margem_por_grupo
  from public.orcamentos where id = orc
  returning id into novo;
  perform set_config('mt.copiando_versao', '1', true);
  insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                      unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, desconto, preco_com_ipi, prazo_entrega_dias,
                                      entrega, multiplicador_antes_ajuste, junta_tipo)
  select novo, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao, unidade, quantidade,
         custo_com_ipi, aliquota_ipi, multiplicador, desconto, preco_com_ipi, prazo_entrega_dias, entrega, multiplicador_antes_ajuste, junta_tipo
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
