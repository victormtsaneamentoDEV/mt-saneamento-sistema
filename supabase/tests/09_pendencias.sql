-- "Sua vez" (pendências por papel).
\set ON_ERROR_STOP 1
\set QUIET 1
create or replace function pg_temp.checar(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALHOU: %', msg; end if;
  raise notice 'ok - %', msg;
end $$;

-- Cenário: um pedido do vendedor (b) em conferência com item pendente e atrasado; outro pago com reserva.
create temp table t_ped as
  with o as (
    insert into orcamentos (vendedor_id, numero, status, cliente_nome, emitido_em)
    values ('00000000-0000-0000-0000-00000000000b', 880001, 'ENVIADO', 'CLIENTE PENDENCIA', dia_cuiaba(now()) - 9) returning id
  )
  select id from o;
insert into pedidos (orcamento_id, vendedor_id, cliente_nome, etapa, prazo_entrega, total)
select (select id from t_ped), '00000000-0000-0000-0000-00000000000b', 'CLIENTE PENDENCIA', 'CONFERENCIA', dia_cuiaba(now()) - 1, 100;
insert into pedido_itens (pedido_id, ordem, descricao, unidade, quantidade, situacao)
select id, 1, 'ITEM X', 'UN', 1, 'PENDENTE' from pedidos where cliente_nome = 'CLIENTE PENDENCIA';
insert into pedido_pagamentos (pedido_id, tipo, valor, vencimento)
select id, 'ENTRADA', 1234.5, dia_cuiaba(now()) - 2 from pedidos where cliente_nome = 'CLIENTE PENDENCIA';
grant select on t_ped to authenticated;

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';  -- vendas
create temp table t_v as select * from minhas_pendencias();
select pg_temp.checar((select count(*) >= 1 from t_v where titulo like '%CLIENTE PENDENCIA' and rotulo = 'Atrasado' and tom = 'perigo'), 'vendedor vê o próprio pedido atrasado primeiro');
select pg_temp.checar((select detalhe = '1 item sem definir de onde sai' from t_v where rotulo = 'Conferência' and titulo like '%CLIENTE PENDENCIA'), 'vendedor vê item sem definir');
select pg_temp.checar((select count(*) = 0 from t_v where tipo = 'pagamento'), 'vendedor não recebe cobrança de parcela');
select pg_temp.checar((select (array_agg(rotulo order by prioridade))[1] = 'Atrasado' from t_v), 'ordem: o mais urgente primeiro');

set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f1';  -- Marco (outro vendedor)
select pg_temp.checar((select count(*) = 0 from minhas_pendencias() where titulo like '%CLIENTE PENDENCIA'), 'outro vendedor não vê pendência alheia');

set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000e';  -- financeiro
select pg_temp.checar((select count(*) = 1 from minhas_pendencias() where tipo = 'pagamento' and detalhe like 'Entrada de R$ 1.234,50 vencida em %'), 'financeiro vê entrada vencida com valor em reais');

set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';  -- estoque
select pg_temp.checar((select count(*) = 0 from minhas_pendencias() where titulo like '%CLIENTE PENDENCIA'), 'estoque não vê conferência de pedido (é dos vendedores)');
reset role;
