-- Fase 5: painel (operacional + visão do chefe) e apoio aos relatórios.

-- Nomes de quem usa o sistema (para listas e histórico). Perfis completos continuam só para Admin/Gerente.
create or replace function public.nomes_usuarios()
returns table (id uuid, nome text)
language sql stable security definer set search_path = public as $$
  select p.id, p.nome from public.perfis p where public.papel_atual() is not null
$$;
revoke execute on function public.nomes_usuarios() from public, anon;
grant execute on function public.nomes_usuarios() to authenticated;

-- Painel do mês (mes = qualquer dia do mês; padrão = mês atual em Cuiabá).
-- Cada bloco só aparece para quem pode ver aquilo (mesmas regras das telas):
--   estoque/categorias: todos (valores em R$ só para quem vê custo);
--   orcamentos/vendedores: Admin, Gerente, Vendas, Leitura;
--   vendas por mês: quem vê custo + Financeiro;  receber: quem vê pagamentos;  pedidos por etapa: todos.
create or replace function public.painel(mes date default null)
returns jsonb
language plpgsql stable security invoker set search_path = public as $$
declare
  ini date := date_trunc('month', coalesce(mes, public.dia_cuiaba(now())))::date;
  fim date := (date_trunc('month', coalesce(mes, public.dia_cuiaba(now()))) + interval '1 month')::date;
  hoje date := public.dia_cuiaba(now());
  custo boolean := public.tem_papel('admin', 'gerente', 'vendas', 'leitura');
  vendas boolean := public.tem_papel('admin', 'gerente', 'vendas', 'leitura', 'financeiro');
  r jsonb;
begin
  if public.papel_atual() is null then
    raise exception 'Acesso negado.' using errcode = 'insufficient_privilege';
  end if;

  r := jsonb_build_object('mes', ini, 've_custo', custo, 've_vendas', vendas, 'estoque', public.resumo_estoque());

  r := r || jsonb_build_object('categorias', (
    select coalesce(jsonb_agg(c order by c.valor desc nulls last, c.unidades desc), '[]')
    from (
      select coalesce(e.categoria, 'SEM CATEGORIA') as categoria, count(*) as produtos,
             coalesce(sum(e.saldo), 0) as unidades,
             count(*) filter (where e.status = 'REPOR') as repor,
             case when custo then coalesce(sum(e.valor_total), 0) end as valor
      from public.estoque_valorizado e join public.produtos p on p.id = e.id
      where p.ativo
      group by 1
    ) c));

  r := r || jsonb_build_object('pedidos_etapa', (
    select coalesce(jsonb_object_agg(etapa, n), '{}') from (
      select etapa::text, count(*) n from public.pedidos where etapa not in ('ENTREGUE', 'CANCELADO') group by 1) x),
    'pedidos_atrasados', (
      select count(*) from public.pedidos where prazo_entrega < hoje and etapa not in ('ENVIADO', 'ENTREGUE', 'CANCELADO')));

  if custo then
    r := r || jsonb_build_object('orcamentos', (
      select jsonb_build_object(
        'abertos',         count(*) filter (where status in ('RASCUNHO', 'ENVIADO')),
        'abertos_valor',   coalesce(sum(total) filter (where status in ('RASCUNHO', 'ENVIADO')), 0),
        'emitidos_mes',    count(*) filter (where emitido_em >= ini and emitido_em < fim),
        'emitidos_valor',  coalesce(sum(total) filter (where emitido_em >= ini and emitido_em < fim), 0),
        'aprovados_mes',   count(*) filter (where status = 'APROVADO' and emitido_em >= ini and emitido_em < fim),
        'perdidos_mes',    count(*) filter (where status = 'PERDIDO' and emitido_em >= ini and emitido_em < fim),
        -- taxa de aprovação dos últimos 90 dias: aprovados / (aprovados + perdidos)
        'aprovados_90',    count(*) filter (where status = 'APROVADO' and emitido_em >= hoje - 90),
        'perdidos_90',     count(*) filter (where status = 'PERDIDO' and emitido_em >= hoje - 90),
        'por_status',      jsonb_build_object(
                             'RASCUNHO', count(*) filter (where status = 'RASCUNHO'), 'ENVIADO', count(*) filter (where status = 'ENVIADO'),
                             'APROVADO', count(*) filter (where status = 'APROVADO'), 'PERDIDO', count(*) filter (where status = 'PERDIDO'),
                             'CANCELADO', count(*) filter (where status = 'CANCELADO')))
      from public.orcamentos_resumo where atual));

    r := r || jsonb_build_object('vendedores', (
      select coalesce(jsonb_agg(v order by v.vendido desc, v.nome), '[]') from (
        select n.nome,
               coalesce((select sum(total) from public.pedidos pd where pd.vendedor_id = n.id and pd.etapa <> 'CANCELADO'
                         and public.dia_cuiaba(pd.criado_em) >= ini and public.dia_cuiaba(pd.criado_em) < fim), 0) as vendido,
               (select count(*) from public.pedidos pd where pd.vendedor_id = n.id and pd.etapa <> 'CANCELADO'
                  and public.dia_cuiaba(pd.criado_em) >= ini and public.dia_cuiaba(pd.criado_em) < fim) as pedidos,
               (select count(*) from public.orcamentos o where o.vendedor_id = n.id and o.atual
                  and o.emitido_em >= ini and o.emitido_em < fim) as orcamentos
        from public.vendedores() n
      ) v where v.vendido > 0 or v.orcamentos > 0));
  end if;

  if vendas then
    r := r || jsonb_build_object('vendas_meses', (
      select coalesce(jsonb_agg(jsonb_build_object('mes', m.mes, 'valor', coalesce(x.valor, 0), 'pedidos', coalesce(x.n, 0)) order by m.mes), '[]')
      from generate_series(ini - interval '11 months', ini, interval '1 month') as m(mes)
      left join (
        select date_trunc('month', public.dia_cuiaba(criado_em))::date as mes, sum(total) valor, count(*) n
        from public.pedidos where etapa <> 'CANCELADO' group by 1
      ) x on x.mes = m.mes::date),
      'vendido_mes', (select coalesce(sum(total), 0) from public.pedidos
                      where etapa <> 'CANCELADO' and public.dia_cuiaba(criado_em) >= ini and public.dia_cuiaba(criado_em) < fim),
      'pedidos_mes', (select count(*) from public.pedidos
                      where etapa <> 'CANCELADO' and public.dia_cuiaba(criado_em) >= ini and public.dia_cuiaba(criado_em) < fim));
  end if;

  if public.tem_papel('admin', 'gerente', 'vendas', 'financeiro', 'leitura') then
    r := r || jsonb_build_object('receber', (
      select jsonb_build_object(
        'aberto',          coalesce(sum(pg.valor), 0),
        'vencido',         coalesce(sum(pg.valor) filter (where pg.vencimento < hoje), 0),
        'vencidas',        count(*) filter (where pg.vencimento < hoje),
        'proximos_30',     coalesce(sum(pg.valor) filter (where pg.vencimento between hoje and hoje + 30), 0))
      from public.pedido_pagamentos pg join public.pedidos pd on pd.id = pg.pedido_id
      where pg.recebido_em is null and pd.etapa <> 'CANCELADO'));
  end if;
  return r;
end $$;
revoke execute on function public.painel(date) from public, anon;
grant execute on function public.painel(date) to authenticated;
