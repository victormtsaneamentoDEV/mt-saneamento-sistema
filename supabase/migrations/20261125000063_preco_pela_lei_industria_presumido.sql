-- Preço "da maneira correta perante a lei" (Victor, 25/11/2026). A MT é INDÚSTRIA (CNAE 25.99-3-99) no LUCRO PRESUMIDO
-- e aproveita o crédito do IPI das compras. Por item, com P = valor da mercadoria SEM IPI:
--   nota            = P × (1 + IPI da venda)                       IPI "por fora": o cliente paga, a MT só repassa
--   custo           = custo com IPI ÷ (1 + IPI da compra)          o IPI pago à PAM volta como crédito
--   ICMS            = alíquota efetiva × P × (1 + IPI)  se consumidor final (não contribuinte ou não informado)
--                   = alíquota efetiva × P              se contribuinte (o IPI não entra na base)
--   PIS + COFINS    = 3,65% × (P − ICMS)                           presumido = cumulativo; sem IPI e sem ICMS na base
--   frete, despesas, comissão, lucro e DIFAL = % da nota
--   ⇒ P = custo sem IPI ÷ [1 − t·k − pc·(1 − t·k) − (frete + despesas + comissão + lucro + DIFAL)·(1 + IPI)]
-- O crédito de ICMS das compras NÃO entra (com a redução de base ele normalmente é estornado; conservador).
-- `encargos` guarda o equivalente para a fórmula custo ÷ (1 − encargos) continuar valendo (regra `preco_regra`);
-- por isso passa a ter 10 casas (com 4 o arredondamento quebrava a regra).
alter table public.orcamento_itens alter column encargos type numeric(12,10);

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
  den := 1 - t * k - pc * (1 - t * k) - x * (1 + ipi_v);
  if den <= 0.05 then
    raise exception 'Encargos acima de 95%% do preço: confira frete, despesas e comissão.';
  end if;
  -- Equivalente "por dentro": preço = custo ÷ (1 − encargos) = custo ÷ (1 + IPI compra) ÷ den × (1 + IPI venda).
  new.encargos := round(1 - den * (1 + ipi_c) / (1 + ipi_v), 10);
  new.preco_com_ipi := ceil(round(new.custo_com_ipi * new.multiplicador * (1 - new.desconto) / (1 - new.encargos), 4));
  return new;
end $function$;
revoke execute on function public.item_aplicar_difal() from public, anon, authenticated;
