-- Estoque em ordem alfanumérica (Victor, 16/11/2026: "coloque para olhar o estoque em ordem alfanumérica").
-- Antes: por categoria e texto ("DN 100" vinha antes de "DN 50"). Agora: pela descrição, com os números pelo valor.
create collation if not exists public.alfanumerica (provider = icu, locale = 'pt-BR-u-kn-true');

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
  -- Ordem alfanumérica pela descrição: DN 50, DN 80, DN 100… (Victor, 16/11/2026).
  order by e.descricao collate public.alfanumerica, e.id
$$;

notify pgrst, 'reload schema';
