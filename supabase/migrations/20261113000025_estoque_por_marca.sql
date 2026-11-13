-- Estoque: filtro por marca (pedido do Victor, 13/11/2026).
-- Mostra os produtos que já tiveram movimento naquela marca (com saldo ou zerados).
drop function if exists public.buscar_estoque(text, text, integer);

create or replace function public.buscar_estoque(
  termo text default null,
  filtro text default null,
  categoria_filtro integer default null,
  marca_filtro integer default null
) returns setof public.estoque_valorizado
language sql stable security invoker set search_path = public as $$
  select e.*
  from public.estoque_valorizado e
  join public.produtos p on p.id = e.id
  where p.ativo
    and (
      coalesce(trim(termo), '') = ''
      or not exists (
        select 1
        from unnest(string_to_array(public.normalizar(trim(termo)), ' ')) as palavra
        where palavra <> ''
          and public.normalizar(
                p.codigo || ' ' || coalesce(p.codigo_sap, '') || ' ' || p.descricao || ' ' ||
                coalesce(e.categoria, '') || ' ' || coalesce(p.medida, '')
              ) not like '%' || palavra || '%'
      )
    )
    and (
      filtro is null
      or (filtro = 'NEGATIVO' and (e.status = 'NEGATIVO' or e.tem_marca_negativa))
      or (filtro in ('ZERADO', 'REPOR', 'OK') and e.status = filtro)
      or (filtro = 'SEM_VALOR' and e.valor_unitario is null)
      or (filtro = 'REVISAO' and e.em_revisao)
    )
    and (categoria_filtro is null or e.categoria_id = categoria_filtro)
    and (marca_filtro is null or exists (
      select 1 from public.movimentos m where m.produto_id = e.id and m.marca_id = marca_filtro
    ))
  order by e.categoria, e.descricao
$$;

revoke execute on function public.buscar_estoque(text, text, integer, integer) from public, anon;
grant execute on function public.buscar_estoque(text, text, integer, integer) to authenticated;
notify pgrst, 'reload schema';
