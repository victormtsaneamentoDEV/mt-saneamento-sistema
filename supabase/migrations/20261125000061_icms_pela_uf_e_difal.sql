-- ICMS pela regra geral da lei (Victor, 25/11/2026: "pode fazer a parte certa pela lei"). Percentuais PROVISÓRIOS até o
-- contador confirmar (Mais → Impostos e custos):
--  * Entrega em MT (ou sem UF): alíquota interna com o benefício, por item — com IPI 13% − 75%, sem IPI 17% − 83%.
--  * Entrega fora de MT: interestadual 12% com a redução de 75% (a regra que valia antes para todas as vendas).
--  * Cliente contribuinte NÃO tira mais o ICMS do preço: a MT recolhe o ICMS da venda do mesmo jeito (o cliente só
--    aproveita o crédito dele).
--  * Cliente NÃO contribuinte fora de MT: a MT paga o DIFAL (interna do destino − 12%) e ele volta a entrar no preço.
--    Contribuinte "não informado" não paga DIFAL (a tela avisa para preencher).

update public.configuracoes
   set valor = valor || '{"reducao_icms_interestadual": 0.75}'::jsonb
 where chave = 'resultado_liquido' and not (valor ? 'reducao_icms_interestadual');

create or replace function public.icms_venda_item_uf(descricao text, cfg jsonb, uf text)
returns numeric language sql stable set search_path to 'public' as $$
  select case
    when uf is null or btrim(uf) = '' or upper(btrim(uf)) = 'MT' then public.icms_venda_item(descricao, cfg)
    else coalesce((cfg ->> 'icms_interestadual')::numeric, 0.12) * (1 - coalesce((cfg ->> 'reducao_icms_interestadual')::numeric, 0.75))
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
  -- DIFAL só para não contribuinte com entrega fora de MT (a MT paga; volta ao preço em 25/11/2026).
  new.difal := public.difal_orcamento(o.cliente_contribuinte, o.entrega_uf);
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
      -- ICMS pela UF de entrega (MT: interna com benefício por item; fora: 12% − 75%). Vale para contribuinte também.
      + public.icms_venda_item_uf(new.descricao, cfg, o.entrega_uf)
      + public.ipi_venda_item(new.descricao, cfg)
      + coalesce(o.despesas_pct, (cfg ->> 'despesas')::numeric, 0.10)
      + case when coalesce(o.frete, '') ~* '^\s*CIF' then coalesce(o.frete_pct, (cfg ->> 'frete_cif')::numeric, 0.10) else 0 end
      + coalesce((cfg ->> 'meta_lucro')::numeric, 0.10)
      + coalesce(o.comissao, 0)
      + new.difal;
  end if;
  new.encargos := round(e, 4);
  new.preco_com_ipi := ceil(round(new.custo_com_ipi * new.multiplicador * (1 - new.desconto) / (1 - new.encargos), 4));
  return new;
end $function$;
revoke execute on function public.item_aplicar_difal() from public, anon, authenticated;

notify pgrst, 'reload schema';
