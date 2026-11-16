-- Sem DIFAL no preço (Victor, 16/11/2026: "vc acrescentou esse imposto do difal de 5%... se a pessoa for contribuinte
-- tiraria o ICMS e se não for deixaria"). A única diferença do campo "contribuinte" é o ICMS (3%):
--   contribuinte → sem ICMS; não contribuinte ou não informado → com ICMS. Nenhum DIFAL em nenhum caso.

create or replace function public.item_aplicar_difal() returns trigger
language plpgsql security definer set search_path = public as $$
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
      + case when o.cliente_contribuinte is true then 0
             else coalesce((cfg ->> 'icms')::numeric, 0.12) * (1 - coalesce((cfg ->> 'reducao_icms')::numeric, 0.75)) end
      + public.ipi_venda_item(new.descricao, cfg)
      + coalesce((cfg ->> 'despesas')::numeric, 0.10)
      + case when coalesce(o.frete, '') ~* '^\s*CIF' then coalesce((cfg ->> 'frete_cif')::numeric, 0.10) else 0 end
      + coalesce((cfg ->> 'meta_lucro')::numeric, 0.10)
      + coalesce(o.comissao, 0);
  end if;
  new.encargos := round(e, 4);
  new.preco_com_ipi := ceil(round(new.custo_com_ipi * new.multiplicador * (1 - new.desconto) / (1 - new.encargos), 4));
  return new;
end $$;

-- Recalcula os itens que tinham DIFAL.
update public.orcamento_itens set encargos = encargos where difal > 0;
