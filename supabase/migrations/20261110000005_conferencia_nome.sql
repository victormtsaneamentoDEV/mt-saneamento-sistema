-- Conferência do dia com o NOME de quem conferiu (perfis só deixa ver o próprio perfil).
create or replace function public.conferencia_do_dia(dia date)
returns table (conferido_em timestamptz, observacoes text, movimentos integer, conferido_por_nome text)
language plpgsql stable security definer set search_path = public as $$
begin
  if public.papel_atual() is null then
    raise exception 'Acesso negado' using errcode = 'insufficient_privilege';
  end if;
  return query
    select c.conferido_em, c.observacoes, c.movimentos, coalesce(pf.nome, '—')
    from public.conferencias_dia c
    left join public.perfis pf on pf.id = c.conferido_por
    where c.dia = conferencia_do_dia.dia;
end $$;
revoke execute on function public.conferencia_do_dia(date) from public, anon;
grant execute on function public.conferencia_do_dia(date) to authenticated;
