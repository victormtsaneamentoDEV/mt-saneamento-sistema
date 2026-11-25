-- Victor, 25/11/2026:
--  1) ICMS por item: itens COM IPI → 13% com redução de 75% (= 3,25%); itens SEM IPI → 17% com redução de 83% (= 2,89%).
--     "Com IPI" = o mesmo critério do IPI de venda (ipi_venda_item > 0: conexões, tubos, parafusos; válvulas, tampas,
--     anéis, arruelas e galvanizados são sem IPI). Cliente contribuinte de ICMS continua sem ICMS.
--  2) Frete e despesas da empresa editáveis (ou removidos) em cada orçamento: frete_pct / despesas_pct; vazio = padrão
--     de Mais → Impostos e custos (10% e 10%). O frete continua só valendo quando o frete é CIF.

update public.configuracoes
   set valor = valor || '{"icms": 0.13, "reducao_icms": 0.75, "icms_sem_ipi": 0.17, "reducao_icms_sem_ipi": 0.83}'::jsonb
 where chave = 'resultado_liquido';

alter table public.orcamentos
  add column if not exists frete_pct numeric(6,4) check (frete_pct is null or (frete_pct >= 0 and frete_pct < 0.5)),
  add column if not exists despesas_pct numeric(6,4) check (despesas_pct is null or (despesas_pct >= 0 and despesas_pct < 0.5));
comment on column public.orcamentos.frete_pct is 'Frete (fração da nota) só deste orçamento; null = padrão da configuração. Só vale com frete CIF.';
comment on column public.orcamentos.despesas_pct is 'Despesas da empresa (fração da nota) só deste orçamento; null = padrão da configuração.';

-- ICMS efetivo de um item (fração da nota).
create or replace function public.icms_venda_item(descricao text, cfg jsonb)
returns numeric language sql stable set search_path to 'public' as $$
  select case
    when public.ipi_venda_item(descricao, cfg) > 0
      then coalesce((cfg ->> 'icms')::numeric, 0.13) * (1 - coalesce((cfg ->> 'reducao_icms')::numeric, 0.75))
    else coalesce((cfg ->> 'icms_sem_ipi')::numeric, 0.17) * (1 - coalesce((cfg ->> 'reducao_icms_sem_ipi')::numeric, 0.83))
  end
$$;

create or replace function public.item_aplicar_difal()
 returns trigger language plpgsql security definer set search_path to 'public'
as $function$
declare
  o public.orcamentos;
  cfg jsonb;
  e numeric := 0;
begin
  select * into o from public.orcamentos where id = new.orcamento_id;
  -- DIFAL não entra mais no preço (Victor, 16/11/2026): só o ICMS, que sai quando o cliente é contribuinte.
  new.difal := 0;
  e := 0;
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
      -- Cliente contribuinte de ICMS: o ICMS não entra no preço (Victor, 16/11/2026).
      -- ICMS por item: com IPI 13% − 75%; sem IPI 17% − 83% (Victor, 25/11/2026).
      + case when o.cliente_contribuinte is true then 0 else public.icms_venda_item(new.descricao, cfg) end
      + public.ipi_venda_item(new.descricao, cfg)
      + coalesce(o.despesas_pct, (cfg ->> 'despesas')::numeric, 0.10)
      + case when coalesce(o.frete, '') ~* '^\s*CIF' then coalesce(o.frete_pct, (cfg ->> 'frete_cif')::numeric, 0.10) else 0 end
      + coalesce((cfg ->> 'meta_lucro')::numeric, 0.10)
      + coalesce(o.comissao, 0);
  end if;
  new.encargos := round(e, 4);
  new.preco_com_ipi := ceil(round(new.custo_com_ipi * new.multiplicador * (1 - new.desconto) / (1 - new.encargos), 4));
  return new;
end $function$;
revoke execute on function public.item_aplicar_difal() from public, anon, authenticated;

create or replace function public.orcamento_reaplicar_difal()
 returns trigger language plpgsql set search_path to 'public'
as $function$
begin
  if new.encargos_no_preco is distinct from old.encargos_no_preco then
    update public.orcamento_itens
       set multiplicador = case when new.encargos_no_preco then 1 else new.multiplicador end
     where orcamento_id = new.id;
  elsif (new.cliente_contribuinte, new.entrega_uf, new.frete, new.comissao, new.frete_pct, new.despesas_pct)
        is distinct from (old.cliente_contribuinte, old.entrega_uf, old.frete, old.comissao, old.frete_pct, old.despesas_pct) then
    update public.orcamento_itens set encargos = encargos where orcamento_id = new.id;  -- o gatilho do item recalcula
  end if;
  return null;
end $function$;
revoke execute on function public.orcamento_reaplicar_difal() from public, anon, authenticated;

drop trigger if exists trg_orcamentos_difal on public.orcamentos;
create trigger trg_orcamentos_difal
  after update of cliente_contribuinte, entrega_uf, frete, encargos_no_preco, comissao, frete_pct, despesas_pct
  on public.orcamentos for each row execute function public.orcamento_reaplicar_difal();

notify pgrst, 'reload schema';
