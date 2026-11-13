-- Impostos, frete e despesas SOMADOS no preço (Victor, 13/11/2026: "as % têm que ir em cima do valor total").
--
-- Antes: preço = custo × multiplicador e o resultado líquido só descontava PIS, COFINS, ICMS, IPI, frete e
-- despesas — o lucro real ficava ~5%. Agora, "por dentro" (como o DIFAL):
--   preço = custo × multiplicador × (1 − desconto) ÷ (1 − encargos)
--   encargos = PIS + COFINS + ICMS efetivo + IPI do item + despesas + frete (só CIF) + DIFAL
-- Assim, depois de pagar tudo, sobra a margem do multiplicador.
-- Orçamentos já existentes ficam como estavam (encargos_no_preco = false) até alguém ligar a chave.

alter table public.orcamentos add column encargos_no_preco boolean not null default true;
update public.orcamentos set encargos_no_preco = false;
comment on column public.orcamentos.encargos_no_preco is
  'Soma PIS, COFINS, ICMS, IPI, despesas, frete (CIF) e DIFAL nos preços (por dentro). false = só o DIFAL.';

alter table public.orcamento_itens add column encargos numeric(6, 4) not null default 0
  check (encargos >= 0 and encargos < 0.8);
comment on column public.orcamento_itens.encargos is 'Fração somada por dentro no preço (inclui o DIFAL).';
update public.orcamento_itens set encargos = difal;

alter table public.orcamento_itens drop constraint preco_regra;
alter table public.orcamento_itens
  add constraint preco_regra check (
    preco_com_ipi = ceil(round(custo_com_ipi * multiplicador * (1 - desconto) / (1 - encargos), 4))
  );

-- IPI que a MT paga na venda deste item: parafuso 6,5%; palavras "sem IPI" → 0; resto 3,25% (configuração).
create or replace function public.ipi_venda_item(descricao text, cfg jsonb)
returns numeric
language sql stable set search_path = public as $$
  select case
    when public.normalizar(descricao) ~ '\m(parafuso|parfuso)' then coalesce((cfg ->> 'ipi_parafuso')::numeric, 0.065)
    when exists (
      select 1 from jsonb_array_elements_text(coalesce(cfg -> 'sem_ipi', '[]'::jsonb)) p
      where p <> '' and position(public.normalizar(p) in public.normalizar(descricao)) > 0
    ) then 0
    else coalesce((cfg ->> 'ipi')::numeric, 0.0325)
  end
$$;
revoke execute on function public.ipi_venda_item(text, jsonb) from public, anon;
grant execute on function public.ipi_venda_item(text, jsonb) to authenticated;

-- Item: DIFAL + encargos do orçamento e preço recalculado (o banco é quem manda no preço).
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
    select valor into cfg from public.configuracoes where chave = 'resultado_liquido';
    cfg := coalesce(cfg, '{}'::jsonb);
    e := e
      + coalesce((cfg ->> 'pis')::numeric, 0.0065)
      + coalesce((cfg ->> 'cofins')::numeric, 0.03)
      + coalesce((cfg ->> 'icms')::numeric, 0.12) * (1 - coalesce((cfg ->> 'reducao_icms')::numeric, 0.75))
      + public.ipi_venda_item(new.descricao, cfg)
      + coalesce((cfg ->> 'despesas')::numeric, 0.10)
      + case when coalesce(o.frete, '') ~* '^\s*CIF' then coalesce((cfg ->> 'frete_cif')::numeric, 0.10) else 0 end;
  end if;
  new.encargos := round(e, 4);
  new.preco_com_ipi := ceil(round(new.custo_com_ipi * new.multiplicador * (1 - new.desconto) / (1 - new.encargos), 4));
  return new;
end $$;
revoke execute on function public.item_aplicar_difal() from public, anon, authenticated;

-- Orçamento: mudou contribuinte, UF, frete ou a chave → reaplica nos itens.
create or replace function public.orcamento_reaplicar_difal() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if (new.cliente_contribuinte, new.entrega_uf, new.frete, new.encargos_no_preco)
     is distinct from (old.cliente_contribuinte, old.entrega_uf, old.frete, old.encargos_no_preco) then
    update public.orcamento_itens set encargos = encargos where orcamento_id = new.id;  -- o gatilho do item recalcula
  end if;
  return null;
end $$;
drop trigger trg_orcamentos_difal on public.orcamentos;
create trigger trg_orcamentos_difal after update of cliente_contribuinte, entrega_uf, frete, encargos_no_preco on public.orcamentos
  for each row execute function public.orcamento_reaplicar_difal();

-- Nova versão copia também "contribuinte" e a chave dos encargos (senão a versão nova perderia o DIFAL/encargos).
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
  insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                      unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, desconto, preco_com_ipi, prazo_entrega_dias, entrega)
  select novo, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao, unidade, quantidade,
         custo_com_ipi, aliquota_ipi, multiplicador, desconto, preco_com_ipi, prazo_entrega_dias, entrega
  from public.orcamento_itens where orcamento_id = orc;
  return novo;
end $function$;
;

notify pgrst, 'reload schema';
