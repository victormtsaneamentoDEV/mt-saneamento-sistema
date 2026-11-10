-- Fase 6: inscrições de push e fila de envio.
\set ON_ERROR_STOP 1
\set QUIET 1
create or replace function pg_temp.checar(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALHOU: %', msg; end if;
  raise notice 'ok - %', msg;
end $$;

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';  -- estoque se inscreve
insert into push_inscricoes (endpoint, p256dh, auth) values ('https://push.exemplo/estoque-1', 'k', 'a');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';  -- vendas
select pg_temp.checar((select count(*) = 0 from push_inscricoes), 'ninguém vê a inscrição dos outros');
do $$ begin
  begin
    insert into push_inscricoes (usuario_id, endpoint, p256dh, auth) values ('00000000-0000-0000-0000-00000000000c', 'https://x/y', 'k', 'a');
    raise exception 'FALHOU: inscreveu outro';
  exception when insufficient_privilege then raise notice 'ok - não inscreve aparelho em nome de outro';
  end;
end $$;
reset role;

update notificacoes set push_em = now();  -- avisos dos testes anteriores já contam como enviados
insert into notificacoes (usuario_id, pedido_id, texto) values ('00000000-0000-0000-0000-00000000000c', null, 'Teste push');
insert into notificacoes (usuario_id, pedido_id, texto) values ('00000000-0000-0000-0000-00000000000a', null, 'Admin sem aparelho');

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
create temp table t1 as select * from pegar_pushes_pendentes();
select pg_temp.checar((select count(*) = 1 and bool_and(texto = 'Teste push' and endpoint = 'https://push.exemplo/estoque-1') from t1), 'pega só avisos novos de quem tem aparelho inscrito');
select pg_temp.checar((select count(*) = 0 from pegar_pushes_pendentes()), 'não manda o mesmo aviso duas vezes');
select remover_inscricao_push('https://push.exemplo/estoque-1');
reset role;
select pg_temp.checar((select count(*) = 0 from push_inscricoes where endpoint = 'https://push.exemplo/estoque-1'), 'inscrição vencida é removida');
set role anon;
do $$ begin
  begin
    perform pegar_pushes_pendentes();
    raise exception 'FALHOU: anon';
  exception when insufficient_privilege then raise notice 'ok - sem login não pega pushes';
  end;
end $$;
reset role;
