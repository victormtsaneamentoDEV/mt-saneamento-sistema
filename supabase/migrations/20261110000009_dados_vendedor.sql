-- Dados de proposta de um vendedor (nome, celular, e-mail, modelo) para quem pode ver orçamentos.
-- perfis só deixa cada um ver o próprio; aqui sai só o necessário para o PDF.
create or replace function public.dados_vendedor_proposta(vendedor uuid)
returns table (nome text, celular text, email text, modelo text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.tem_papel('admin', 'gerente', 'vendas', 'leitura') then
    raise exception 'Acesso negado' using errcode = 'insufficient_privilege';
  end if;
  return query
    select coalesce(p.proposta_nome, p.nome), coalesce(p.proposta_celular, p.celular, ''),
           coalesce(p.proposta_email, p.email, ''), p.proposta_modelo
    from public.perfis p where p.id = vendedor;
end $$;
revoke execute on function public.dados_vendedor_proposta(uuid) from public, anon;
grant execute on function public.dados_vendedor_proposta(uuid) to authenticated;
