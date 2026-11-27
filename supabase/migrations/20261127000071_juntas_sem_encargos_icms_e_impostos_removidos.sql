-- Victor, 27/11/2026:
--  1) JTI/JTE: só o VALOR da junta entra no preço do item, sem impostos/encargos em cima. custo_jti/custo_jte (por
--     unidade) somam direto no preço; custo_com_ipi volta a ser só o da peça. Regra preco_regra passa a somar as juntas.
--  2) ICMS: em MT 17% com redução de 85% (todos os itens); fora de MT 12% com redução de 70%.
--  3) Tirar imposto específico de um orçamento: orcamentos.impostos_removidos (PIS, COFINS, ICMS, IRPJ_CSLL).
alter table public.orcamentos add column if not exists impostos_removidos text[] not null default '{}'
  check (impostos_removidos <@ array['PIS', 'COFINS', 'ICMS', 'IRPJ_CSLL']::text[]);

alter table public.orcamento_itens drop constraint if exists preco_regra;
alter table public.orcamento_itens add constraint preco_regra check (
  preco_com_ipi = ceil(round(custo_com_ipi * multiplicador * (1 - desconto) / (1 - encargos)
                             + coalesce(custo_jti, 0) + coalesce(custo_jte, 0), 4))) not valid;

create or replace function public.item_aplicar_difal()
 returns trigger language plpgsql security definer set search_path to 'public'
as $function$
declare
  o public.orcamentos; cfg jsonb; ipi_v numeric; ipi_c numeric; t numeric; k numeric; pc numeric; ir numeric; x numeric; den numeric;
  juntas numeric := coalesce(new.custo_jti, 0) + coalesce(new.custo_jte, 0);
begin
  select * into o from public.orcamentos where id = new.orcamento_id;
  new.difal := public.difal_orcamento(o.cliente_contribuinte, o.entrega_uf);
  if not o.encargos_no_preco then
    new.encargos := 0;
    new.preco_com_ipi := ceil(round(new.custo_com_ipi * new.multiplicador * (1 - new.desconto) + juntas, 4));
    return new;
  end if;
  if tg_op = 'INSERT' and coalesce(current_setting('mt.copiando_versao', true), '') <> '1' then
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
  new.preco_com_ipi := ceil(round(new.custo_com_ipi * new.multiplicador * (1 - new.desconto) / (1 - new.encargos) + juntas, 4));
  return new;
end $function$;
revoke execute on function public.item_aplicar_difal() from public, anon, authenticated;

create or replace function public.orcamento_reaplicar_difal()
 returns trigger language plpgsql set search_path to 'public'
as $function$
begin
  if new.encargos_no_preco is distinct from old.encargos_no_preco then
    update public.orcamento_itens set multiplicador = case when new.encargos_no_preco then 1 else new.multiplicador end where orcamento_id = new.id;
  elsif (new.cliente_contribuinte, new.entrega_uf, new.frete, new.comissao, new.frete_pct, new.despesas_pct, new.impostos_removidos)
        is distinct from (old.cliente_contribuinte, old.entrega_uf, old.frete, old.comissao, old.frete_pct, old.despesas_pct, old.impostos_removidos) then
    update public.orcamento_itens set encargos = encargos where orcamento_id = new.id;  -- o gatilho do item recalcula
  end if;
  return null;
end $function$;
-- Item que já tinha a junta somada no custo: tira do custo (agora vai direto no preço).
update public.orcamento_itens
   set custo_com_ipi = custo_com_ipi - coalesce(custo_jti, 0) - coalesce(custo_jte, 0)
 where custo_jti is not null or custo_jte is not null;

drop trigger if exists trg_orcamentos_difal on public.orcamentos;
create trigger trg_orcamentos_difal after update of cliente_contribuinte, entrega_uf, frete, encargos_no_preco, comissao, frete_pct,
  despesas_pct, impostos_removidos on public.orcamentos for each row execute function public.orcamento_reaplicar_difal();

-- ICMS novo (mantém o que estiver desligado na tela: desligado fica 0 e o número novo vai para "guardados").
update public.configuracoes c
   set valor = c.valor || jsonb_build_object(
     'icms', case when c.valor -> 'guardados' ? 'icms' then 0 else 0.17 end,
     'reducao_icms', case when c.valor -> 'guardados' ? 'reducao_icms' then 0 else 0.85 end,
     'icms_sem_ipi', case when c.valor -> 'guardados' ? 'icms_sem_ipi' then 0 else 0.17 end,
     'reducao_icms_sem_ipi', case when c.valor -> 'guardados' ? 'reducao_icms_sem_ipi' then 0 else 0.85 end,
     'icms_interestadual', case when c.valor -> 'guardados' ? 'icms_interestadual' then 0 else 0.12 end,
     'reducao_icms_interestadual', case when c.valor -> 'guardados' ? 'reducao_icms_interestadual' then 0 else 0.70 end)
 where c.chave = 'resultado_liquido';

alter table public.orcamento_itens validate constraint preco_regra;
notify pgrst, 'reload schema';
