-- IRPJ + CSLL no preço (Victor, 27/11/2026, pelos DARFs do 3º tri/2026: ≈ 3,08% da receita sem IPI — IRPJ 15% + 10%
-- adicional sobre 8%, CSLL 9% sobre 12%). Entra no denominador sobre P (valor sem IPI): den −= irpj_csll.
-- Config resultado_liquido.irpj_csll (editável/desligável em Mais → Impostos e custos; desligado = 0).
update public.configuracoes set valor = valor || '{"irpj_csll": 0.0308}'::jsonb
 where chave = 'resultado_liquido' and not (valor ? 'irpj_csll');
create or replace function public.item_aplicar_difal()
 returns trigger language plpgsql security definer set search_path to 'public'
as $function$
declare
  o public.orcamentos;
  cfg jsonb;
  ipi_v numeric;
  ipi_c numeric;
  t numeric;
  k numeric;
  pc numeric;
  x numeric;
  den numeric;
begin
  select * into o from public.orcamentos where id = new.orcamento_id;
  -- DIFAL só para não contribuinte com entrega fora de MT (a MT paga).
  new.difal := public.difal_orcamento(o.cliente_contribuinte, o.entrega_uf);
  if not o.encargos_no_preco then
    new.encargos := 0;
    new.preco_com_ipi := ceil(round(new.custo_com_ipi * new.multiplicador * (1 - new.desconto), 4));
    return new;
  end if;
  -- Item novo nasce com multiplicador 1 (o lucro já está nos encargos). Cópia de versão mantém o que veio.
  if tg_op = 'INSERT' and coalesce(current_setting('mt.copiando_versao', true), '') <> '1' then
    new.multiplicador := 1;
  end if;
  select valor into cfg from public.configuracoes where chave = 'resultado_liquido';
  cfg := coalesce(cfg, '{}'::jsonb);
  ipi_v := public.ipi_venda_item(new.descricao, cfg);
  ipi_c := coalesce(new.aliquota_ipi, 0);
  t := public.icms_venda_item_uf(new.descricao, cfg, o.entrega_uf);
  k := case when o.cliente_contribuinte is true then 1 else 1 + ipi_v end;
  pc := coalesce((cfg ->> 'pis')::numeric, 0.0065) + coalesce((cfg ->> 'cofins')::numeric, 0.03);
  x := coalesce(o.despesas_pct, (cfg ->> 'despesas')::numeric, 0.10)
     + case when coalesce(o.frete, '') ~* '^\s*CIF' then coalesce(o.frete_pct, (cfg ->> 'frete_cif')::numeric, 0.10) else 0 end
     + coalesce((cfg ->> 'meta_lucro')::numeric, 0.10)
     + coalesce(o.comissao, 0)
     + new.difal;
  den := 1 - t * k - pc * (1 - t * k) - coalesce((cfg ->> 'irpj_csll')::numeric, 0) - x * (1 + ipi_v);
  if den <= 0.05 then
    raise exception 'Encargos acima de 95%% do preço: confira frete, despesas e comissão.';
  end if;
  -- Equivalente "por dentro": preço = custo ÷ (1 − encargos) = custo ÷ (1 + IPI compra) ÷ den × (1 + IPI venda).
  new.encargos := round(1 - den * (1 + ipi_c) / (1 + ipi_v), 10);
  new.preco_com_ipi := ceil(round(new.custo_com_ipi * new.multiplicador * (1 - new.desconto) / (1 - new.encargos), 4));
  return new;
end $function$;
revoke execute on function public.item_aplicar_difal() from public, anon, authenticated;
