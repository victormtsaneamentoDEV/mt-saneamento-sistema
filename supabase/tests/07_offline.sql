-- Fase 6: fila de lançamentos feitos sem internet.
\set ON_ERROR_STOP 1
\set QUIET 1
create or replace function pg_temp.checar(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALHOU: %', msg; end if;
  raise notice 'ok - %', msg;
end $$;
create temp table t_ini as
  select coalesce((select s.saldo from saldos_marca s join produtos p on p.id = s.produto_id join marcas m on m.id = s.marca_id
                   where p.codigo = 'JDTA-0002' and m.nome = 'PAM'), 0) s;
grant select on t_ini to authenticated;
create or replace function pg_temp.saldo() returns numeric language sql as $$
  select coalesce((select s.saldo from saldos_marca s join produtos p on p.id = s.produto_id join marcas m on m.id = s.marca_id
                   where p.codigo = 'JDTA-0002' and m.nome = 'PAM'), 0)
$$;
create temp table t_itens as
  select jsonb_build_array(jsonb_build_object('produto_id', (select id from produtos where codigo = 'JDTA-0002'),
                                              'marca_id', (select id from marcas where nome = 'PAM'), 'quantidade', 2)) j;
grant select on t_itens to authenticated;

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';  -- estoque
create temp table t_a as select lancar_offline('11111111-1111-1111-1111-111111111111', (select j from t_itens), 'ENTRADA', 'Chegou do fornecedor', 'NF 9', now() - interval '2 hours') id;
create temp table t_b as select lancar_offline('11111111-1111-1111-1111-111111111111', (select j from t_itens), 'ENTRADA', 'Chegou do fornecedor', 'NF 9', now() - interval '2 hours') id;
select pg_temp.checar((select count(*) = 1 from t_a) and (select array_agg(id) from t_a) = (select array_agg(id) from t_b), 'reenviar a mesma chave devolve o mesmo lançamento');
select pg_temp.checar(pg_temp.saldo() = (select s from t_ini) + 2, 'entrada offline soma uma vez só');
select pg_temp.checar((select ocorrido_em < now() - interval '1 hour' and usuario_id = auth.uid() and observacoes = 'Lançado sem internet'
                       from movimentos where id = (select id from t_a)), 'guarda a hora do aparelho, quem lançou e a observação');
select lancar_offline('22222222-2222-2222-2222-222222222222', (select j from t_itens), 'SAIDA', 'Venda balcão', null, now() + interval '3 days');
select pg_temp.checar((select ocorrido_em <= now() from movimentos where origem_id = 'offline:22222222-2222-2222-2222-222222222222:0'), 'hora no futuro vira agora');
select pg_temp.checar(pg_temp.saldo() = (select s from t_ini), 'saída offline baixa');
do $$ begin
  begin
    perform lancar_offline(gen_random_uuid(), (select j from t_itens), 'AJUSTE_SAIDA', 'x');
    raise exception 'FALHOU: ajuste offline';
  exception when invalid_parameter_value then raise notice 'ok - sem internet só entrada ou saída';
  end;
end $$;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';  -- vendas
do $$ begin
  begin
    perform lancar_offline(gen_random_uuid(), (select j from t_itens), 'ENTRADA', 'x');
    raise exception 'FALHOU: vendas lançou';
  exception when insufficient_privilege then raise notice 'ok - vendas não lança estoque nem pela fila';
  end;
end $$;
reset role;
