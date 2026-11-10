-- Fase 5: painel e totais que precisam bater com os relatórios.
\set ON_ERROR_STOP 1
\set QUIET 1
create or replace function pg_temp.checar(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALHOU: %', msg; end if;
  raise notice 'ok - %', msg;
end $$;

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';  -- admin
create temp table t_p as select painel() j;
select pg_temp.checar((select (j->'estoque'->>'valor')::numeric from t_p) =
                      (select coalesce(sum(e.valor_total), 0) from estoque_valorizado e join produtos p on p.id = e.id where p.ativo),
  'valor do painel = soma do estoque valorizado (mesma base do relatório)');
select pg_temp.checar((select (j->'estoque'->>'valor')::numeric from t_p) =
                      (select sum((c->>'valor')::numeric) from t_p, jsonb_array_elements(j->'categorias') c),
  'soma das categorias = valor total');
select pg_temp.checar((select (j->'estoque'->>'unidades')::numeric from t_p) =
                      (select sum((c->>'unidades')::numeric) from t_p, jsonb_array_elements(j->'categorias') c),
  'unidades por categoria somam o total');
select pg_temp.checar((select jsonb_array_length(j->'vendas_meses') = 12 from t_p), 'vendas dos últimos 12 meses');
select pg_temp.checar((select (j->>'vendido_mes')::numeric from t_p) =
                      (select coalesce(sum(total), 0) from pedidos where etapa <> 'CANCELADO' and dia_cuiaba(criado_em) >= date_trunc('month', dia_cuiaba(now()))::date),
  'vendido no mês ignora pedido cancelado');
select pg_temp.checar((select (j->>'vendido_mes')::numeric = (select sum((m->>'valor')::numeric) from jsonb_array_elements(j->'vendas_meses') m
                        where (m->>'mes')::date = date_trunc('month', dia_cuiaba(now()))::date) from t_p),
  'barra do mês atual = vendido no mês');
select pg_temp.checar((select (j->'orcamentos'->>'aprovados_90')::int >= 1 from t_p), 'conta orçamentos aprovados');
select pg_temp.checar((select jsonb_array_length(j->'vendedores') >= 1 from t_p), 'ranking por vendedor');
select pg_temp.checar((select j ? 'receber' from t_p), 'admin vê contas a receber');
select pg_temp.checar((select (j->'estoque'->>'valor') is not null and (j->'categorias'->0->>'valor') is not null from t_p), 'admin vê valores');
drop table t_p;

set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';  -- estoque
create temp table t_p as select painel() j;
select pg_temp.checar((select (j->'estoque'->>'valor') is null and (j->'categorias'->0->>'valor') is null from t_p), 'estoque não vê valores em R$');
select pg_temp.checar((select not (j ? 'orcamentos') and not (j ? 'vendas_meses') and not (j ? 'receber') from t_p), 'estoque não vê orçamentos, vendas nem a receber');
select pg_temp.checar((select j ? 'pedidos_etapa' from t_p), 'estoque vê pedidos por etapa');
select pg_temp.checar((select count(*) >= 4 from nomes_usuarios()), 'estoque enxerga os nomes de quem usa o sistema');
drop table t_p;

set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000e';  -- financeiro
create temp table t_p as select painel() j;
select pg_temp.checar((select j ? 'vendas_meses' and j ? 'receber' and not (j ? 'orcamentos') from t_p), 'financeiro vê vendas e a receber, não orçamentos');
drop table t_p;
reset role;

set role anon;
do $$ begin
  begin
    perform public.painel();
    raise exception 'FALHOU: anônimo leu o painel';
  exception when insufficient_privilege then raise notice 'ok - sem login não vê o painel';
  end;
end $$;
reset role;
