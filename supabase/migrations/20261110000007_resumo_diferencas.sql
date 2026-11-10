-- Resumo das diferenças calculado no banco (a API devolve no máximo 1.000 linhas por consulta,
-- então contar no aplicativo dava "1.000" para tabelas com 5 mil itens alterados).
create or replace function public.resumo_diferencas_tabela(tabela bigint)
returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'alterados', count(*) filter (where situacao = 'ALTERADO'),
    'subiram',   count(*) filter (where situacao = 'ALTERADO' and variacao > 0),
    'baixaram',  count(*) filter (where situacao = 'ALTERADO' and variacao < 0),
    'novos',     count(*) filter (where situacao = 'NOVO'),
    'removidos', count(*) filter (where situacao = 'REMOVIDO'),
    'media',     round(avg(variacao) filter (where situacao = 'ALTERADO'), 2),
    'tem_anterior', exists (
      select 1 from public.tabelas_preco t, public.tabelas_preco a
      where a.id = tabela and t.marca_id = a.marca_id and t.modalidade = a.modalidade and (t.emitida_em, t.id) < (a.emitida_em, a.id)
    )
  )
  from public.diferencas_tabela(tabela)
$$;
revoke execute on function public.resumo_diferencas_tabela(bigint) from public, anon;
grant execute on function public.resumo_diferencas_tabela(bigint) to authenticated;
