-- Sessão: perfil + avisos numa consulta.
\set ON_ERROR_STOP 1
\set QUIET 1
create or replace function pg_temp.checar(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALHOU: %', msg; end if;
  raise notice 'ok - %', msg;
end $$;
update notificacoes set lida_em = now() where usuario_id = '00000000-0000-0000-0000-00000000000c';
insert into notificacoes (usuario_id, texto) values ('00000000-0000-0000-0000-00000000000c', 'a'), ('00000000-0000-0000-0000-00000000000c', 'b');
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
select pg_temp.checar((select count(*) = 1 and bool_and(papel = 'estoque' and ativo and avisos = 2) from minha_sessao()), 'minha_sessao traz papel, ativo e 2 avisos não lidos');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ff';
select pg_temp.checar((select count(*) = 0 from minha_sessao()), 'sem perfil não retorna nada');
reset role;
set role anon;
do $$ begin
  begin
    perform minha_sessao();
    raise exception 'FALHOU: anon';
  exception when insufficient_privilege then raise notice 'ok - sem login não chama minha_sessao';
  end;
end $$;
reset role;
