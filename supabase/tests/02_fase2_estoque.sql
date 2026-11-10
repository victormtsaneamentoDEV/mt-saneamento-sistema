-- Fase 2: lançamentos, lote, transferência, conferência do dia e inventário.
-- Usa os usuários e produtos criados em 01_rls_e_regras.sql.
\set ON_ERROR_STOP 1
\set QUIET 1

create or replace function pg_temp.checar(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALHOU: %', msg; end if;
  raise notice 'ok - %', msg;
end $$;
create or replace function pg_temp.saldo(cod text, marca text) returns numeric language sql as $$
  select coalesce((select s.saldo from saldos_marca s join produtos p on p.id = s.produto_id join marcas m on m.id = s.marca_id
                   where p.codigo = cod and m.nome = marca), 0)
$$;
create or replace function pg_temp.pid(cod text) returns uuid language sql as $$ select id from produtos where codigo = cod $$;
create or replace function pg_temp.mid(nome text) returns smallint language sql as $$ select id from marcas where marcas.nome = mid.nome $$;

-- Valores antes (em 01: JDTA-0001 = SEM MARCA 40, PAM −2; JDTA-0002 = PAM 3)
select pg_temp.checar(pg_temp.saldo('JDTA-0002', 'PAM') = 3 and pg_temp.saldo('JDTA-0001', 'SEM MARCA') = 40, 'estado inicial dos testes');

-- Estoquista ---------------------------------------------------------------------------
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';

select pg_temp.checar((select count(*) = 1 from lancar_movimentos(
  jsonb_build_array(jsonb_build_object('produto_id', pg_temp.pid('JDTA-0002'), 'marca_id', pg_temp.mid('PAM'), 'quantidade', 2)),
  'ENTRADA', 'Compra', 'NF 123')), 'lançar uma entrada');
select pg_temp.checar(pg_temp.saldo('JDTA-0002', 'PAM') = 5, 'entrada soma no saldo da marca (3 + 2 = 5)');

select pg_temp.checar((select count(*) = 2 from lancar_movimentos(
  jsonb_build_array(
    jsonb_build_object('produto_id', pg_temp.pid('JDTA-0002'), 'marca_id', pg_temp.mid('PAM'), 'quantidade', 1),
    jsonb_build_object('produto_id', pg_temp.pid('JDTA-0001'), 'marca_id', pg_temp.mid('SEM MARCA'), 'quantidade', 2)),
  'SAIDA', 'Venda', 'NF 999')), 'lançar saída em lote (2 itens)');
select pg_temp.checar((select count(distinct grupo) = 1 and count(*) = 2 from movimentos where documento = 'NF 999'), 'itens do lote ficam ligados pelo mesmo grupo');
select pg_temp.checar(pg_temp.saldo('JDTA-0002', 'PAM') = 4 and pg_temp.saldo('JDTA-0001', 'SEM MARCA') = 38, 'saídas do lote baixaram os saldos');

do $$ begin
  begin
    perform lancar_movimentos(jsonb_build_array(
      jsonb_build_object('produto_id', pg_temp.pid('JDTA-0002'), 'marca_id', pg_temp.mid('PAM'), 'quantidade', 1),
      jsonb_build_object('produto_id', pg_temp.pid('JDTA-0001'), 'marca_id', pg_temp.mid('PAM'), 'quantidade', 1.5)),
      'SAIDA', 'Venda', 'NF LOTE-RUIM');
    raise exception 'FALHOU: lote com erro passou';
  exception when check_violation then raise notice 'ok - lote é tudo ou nada (UN com 1,5 cancela o lote inteiro)';
  end;
end $$;
select pg_temp.checar((select count(*) = 0 from movimentos where documento = 'NF LOTE-RUIM') and pg_temp.saldo('JDTA-0002', 'PAM') = 4,
  'nada do lote com erro ficou gravado');

do $$ begin
  begin
    perform lancar_movimentos(jsonb_build_array(jsonb_build_object('produto_id', pg_temp.pid('JDTA-0002'), 'marca_id', 1, 'quantidade', 1)), 'INICIAL');
    raise exception 'FALHOU: lançou INICIAL';
  exception when invalid_parameter_value then raise notice 'ok - não dá para lançar "estoque inicial" pela tela';
  end;
  begin
    perform lancar_movimentos(jsonb_build_array(jsonb_build_object('produto_id', pg_temp.pid('JDTA-0002'), 'marca_id', 1, 'quantidade', 1)), 'AJUSTE_SAIDA');
    raise exception 'FALHOU: ajuste sem motivo';
  exception when check_violation then raise notice 'ok - ajuste sem motivo é recusado';
  end;
  begin
    perform lancar_movimentos('[]'::jsonb, 'ENTRADA');
    raise exception 'FALHOU: lote vazio';
  exception when invalid_parameter_value then raise notice 'ok - lote vazio é recusado';
  end;
end $$;

-- Transferência
select transferir_entre_marcas(pg_temp.pid('JDTA-0001'), pg_temp.mid('SEM MARCA'), pg_temp.mid('PAM'), 2, 'Etiqueta conferida: é PAM');
select pg_temp.checar(pg_temp.saldo('JDTA-0001', 'PAM') = 0 and pg_temp.saldo('JDTA-0001', 'SEM MARCA') = 36, 'transferência: sai de uma marca e entra na outra');
select pg_temp.checar((select saldo = 36 from estoque_produtos where codigo = 'JDTA-0001'), 'transferência não muda o total');
do $$ begin
  begin
    perform transferir_entre_marcas(pg_temp.pid('JDTA-0001'), 1::smallint, 1::smallint, 1, 'x');
    raise exception 'FALHOU: mesma marca';
  exception when invalid_parameter_value then raise notice 'ok - transferência para a mesma marca é recusada';
  end;
  begin
    perform transferir_entre_marcas(pg_temp.pid('JDTA-0001'), 1::smallint, 5::smallint, 1, ' ');
    raise exception 'FALHOU: sem motivo';
  exception when invalid_parameter_value then raise notice 'ok - transferência exige motivo';
  end;
end $$;

-- Conferência do dia
select pg_temp.checar((select count(*) from movimentos_do_dia(dia_cuiaba(now()))) =
                      (select count(*) from movimentos where dia_cuiaba(ocorrido_em) = dia_cuiaba(now()) and tipo <> 'INICIAL'),
  'movimentos do dia (sem o estoque inicial)');
select pg_temp.checar((select bool_and(autor is not null) and bool_or(autor = 'Estoquista') from movimentos_do_dia(dia_cuiaba(now()))),
  'movimentos do dia mostram quem lançou');
select pg_temp.checar((select c.movimentos = (select count(*) from movimentos_do_dia(dia_cuiaba(now())))
                       and c.conferido_por = '00000000-0000-0000-0000-00000000000c'
                       from conferir_dia(dia_cuiaba(now()), 'Tudo certo') c), 'estoque confere o dia');
select pg_temp.checar((select count(*) = 1 from conferir_dia(dia_cuiaba(now()), 'Conferido de novo')), 'pode conferir o mesmo dia de novo (atualiza)');

-- Inventário
insert into inventarios (titulo) values ('Contagem JDTA');
insert into inventario_contagens (inventario_id, produto_id, marca_id, quantidade)
values ((select max(id) from inventarios), pg_temp.pid('JDTA-0001'), pg_temp.mid('PAM'), 5),
       ((select max(id) from inventarios), pg_temp.pid('JDTA-0001'), pg_temp.mid('SEM MARCA'), 30),
       ((select max(id) from inventarios), pg_temp.pid('JDTA-0002'), pg_temp.mid('PAM'), 4);
do $$ begin
  begin
    insert into inventario_contagens (inventario_id, produto_id, marca_id, quantidade)
    values ((select max(id) from inventarios), pg_temp.pid('VAL-1'), 1, 2.5);
    raise exception 'FALHOU: contagem fracionada em UN';
  exception when check_violation then raise notice 'ok - contagem em UN não aceita fração';
  end;
end $$;
select pg_temp.checar((select count(*) = 3 and sum(diferenca) = (5 - 0) + (30 - 36) + 0
                       from diferencas_inventario((select max(id) from inventarios))), 'diferenças: contado × sistema');
select pg_temp.checar((select (r ->> 'ajustes_entrada')::int = 1 and (r ->> 'ajustes_saida')::int = 1 and (r ->> 'sem_diferenca')::int = 1
                       from finalizar_inventario((select max(id) from inventarios)) r), 'finalizar gera 1 ajuste de entrada e 1 de saída');
select pg_temp.checar(pg_temp.saldo('JDTA-0001', 'PAM') = 5 and pg_temp.saldo('JDTA-0001', 'SEM MARCA') = 30 and pg_temp.saldo('JDTA-0002', 'PAM') = 4,
  'depois do inventário o sistema fica igual à contagem');
select pg_temp.checar((select bool_and(motivo like 'Inventário #%: Contagem JDTA') from movimentos where tipo in ('AJUSTE_ENTRADA', 'AJUSTE_SAIDA') and motivo like 'Inventário%'),
  'ajustes do inventário têm motivo automático');
do $$ begin
  begin
    perform finalizar_inventario((select max(id) from inventarios));
    raise exception 'FALHOU: finalizou duas vezes';
  exception when invalid_parameter_value then raise notice 'ok - inventário não pode ser finalizado duas vezes';
  end;
end $$;
update inventario_contagens set quantidade = 99 where inventario_id = (select max(id) from inventarios);
select pg_temp.checar((select bool_and(quantidade <> 99) from inventario_contagens), 'contagem não muda depois de finalizado');
reset role;

-- Vendas não lança nem confere nem inventaria ------------------------------------------------
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
do $$ begin
  begin
    perform lancar_movimentos(jsonb_build_array(jsonb_build_object('produto_id', pg_temp.pid('JDTA-0002'), 'marca_id', 1, 'quantidade', 1)), 'ENTRADA');
    raise exception 'FALHOU: vendas lançou';
  exception when insufficient_privilege then raise notice 'ok - vendas não lança estoque (nem em lote)';
  end;
  begin
    perform transferir_entre_marcas(pg_temp.pid('JDTA-0001'), 1::smallint, 5::smallint, 1, 'x');
    raise exception 'FALHOU: vendas transferiu';
  exception when insufficient_privilege then raise notice 'ok - vendas não transfere';
  end;
  begin
    perform conferir_dia(dia_cuiaba(now()));
    raise exception 'FALHOU: vendas conferiu';
  exception when insufficient_privilege then raise notice 'ok - vendas não confere o dia';
  end;
  begin
    insert into inventarios (titulo) values ('x');
    raise exception 'FALHOU: vendas criou inventário';
  exception when insufficient_privilege then raise notice 'ok - vendas não cria inventário';
  end;
end $$;
select pg_temp.checar((select count(*) > 0 from movimentos_do_dia(dia_cuiaba(now()))), 'vendas consulta os movimentos do dia');
reset role;

-- Inativo não vê o dia.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000e';
do $$ begin
  begin
    perform * from movimentos_do_dia(current_date);
    raise exception 'FALHOU: inativo leu o dia';
  exception when insufficient_privilege then raise notice 'ok - usuário inativo não vê os movimentos do dia';
  end;
end $$;
reset role;

-- Nome de quem conferiu, visível para qualquer usuário ativo (migração 5).
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select pg_temp.checar((select conferido_por_nome = 'Estoquista' from conferencia_do_dia(dia_cuiaba(now()))),
  'vendas vê o nome de quem conferiu o dia');
reset role;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000e';
do $$ begin
  begin
    perform * from conferencia_do_dia(current_date);
    raise exception 'FALHOU: inativo leu a conferência';
  exception when insufficient_privilege then raise notice 'ok - usuário inativo não vê a conferência';
  end;
end $$;
reset role;
