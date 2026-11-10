-- Desempenho: perfil + avisos não lidos numa ida só ao banco (antes eram duas consultas em sequência por página).
create or replace function public.minha_sessao()
returns table (nome text, papel public.papel, ativo boolean, avisos integer)
language sql stable security invoker set search_path = public as $$
  select p.nome, p.papel, p.ativo,
         (select count(*)::integer from public.notificacoes n where n.usuario_id = p.id and n.lida_em is null)
  from public.perfis p
  where p.id = (select auth.uid())
$$;
revoke execute on function public.minha_sessao() from public, anon;
grant execute on function public.minha_sessao() to authenticated;
