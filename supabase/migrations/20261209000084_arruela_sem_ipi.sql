-- Arruela sem IPI (Victor, 09/12/2026: "as arruelas não têm IPI"): o item do orçamento grava aliquota_ipi = 0
-- (a tabela PAM traz 5,2% na ABMF). A venda já era sem IPI; agora o PDF e o crédito de IPI do custo também.

create or replace function public.item_aplicar_difal()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  o public.orcamentos; cfg jsonb; ipi_v numeric; ipi_c numeric; t numeric; k numeric; pc numeric; ir numeric; x numeric; den numeric;
  juntas numeric := coalesce(new.custo_jti, 0) + coalesce(new.custo_jte, 0);
  copiando boolean := coalesce(current_setting('mt.copiando_versao', true), '') = '1';
begin
  select * into o from public.orcamentos where id = new.orcamento_id;
  -- Arruela não tem IPI na compra nem na venda (Victor, 09/12/2026), mesmo que a tabela PAM traga 5,2%.
  if new.descricao ~* '^\s*arruela' then
    new.aliquota_ipi := 0;
  end if;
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
      new.multiplicador := round(coalesce(o.margem_custo, public.fator_margem_item(new.descricao,
                             (select valor from public.configuracoes where chave = 'margem_padrao'))) * (1 - new.encargos), 10);
    elsif tg_op = 'UPDATE' and coalesce(current_setting('mt.manter_preco', true), '') = '1'
          and new.multiplicador = old.multiplicador and old.encargos < 1 then
      new.multiplicador := round(old.multiplicador * (1 - new.encargos) / (1 - old.encargos), 10);
    end if;
  end if;
  new.preco_com_ipi := ceil(round(new.custo_com_ipi * new.multiplicador * (1 - new.desconto) / (1 - new.encargos) + juntas, 4));
  return new;
end $$;
revoke execute on function public.item_aplicar_difal() from public, anon, authenticated;
