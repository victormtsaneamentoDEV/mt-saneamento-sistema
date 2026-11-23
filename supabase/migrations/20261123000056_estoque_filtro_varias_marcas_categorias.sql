-- Filtro do estoque com várias marcas e várias categorias ao mesmo tempo (Victor, 23/11/2026: "todas as marcas e
-- todas as categorias para selecionar como uma caixa de seleção"). Novos parâmetros categorias_filtro/marcas_filtro
-- (listas); os antigos (um id só) continuam valendo para quem já chama assim (relatórios, busca).
drop function if exists public.buscar_estoque(text, text, integer, integer);
CREATE OR REPLACE FUNCTION public.buscar_estoque(termo text DEFAULT NULL::text, filtro text DEFAULT NULL::text, categoria_filtro integer DEFAULT NULL::integer, marca_filtro integer DEFAULT NULL::integer, categorias_filtro integer[] DEFAULT NULL::integer[], marcas_filtro integer[] DEFAULT NULL::integer[])
 RETURNS SETOF estoque_valorizado
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  select e.*
  from public.estoque_valorizado e
  join public.produtos p on p.id = e.id
  where p.ativo
    -- Em revisão fica fora do estoque e das buscas; aparece só em Pendências (Em revisão e Sem valor) (Victor, 23/11/2026).
    and (not coalesce(e.em_revisao, false) or filtro in ('REVISAO', 'SEM_VALOR'))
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
    and (coalesce(cardinality(categorias_filtro), 0) = 0 or e.categoria_id = any (categorias_filtro))
    and (coalesce(cardinality(marcas_filtro), 0) = 0 or exists (
      select 1 from public.movimentos m where m.produto_id = e.id and m.marca_id = any (marcas_filtro)
    ))
  -- Ordem alfanumérica pela descrição: DN 50, DN 80, DN 100… (Victor, 16/11/2026).
  -- Chave sem hífens/espaços repetidos e com "C 11" = "C11" (Victor, 19/11/2026: "arrume o estoque por ordem alfanumérica").
  order by public.chave_alfanumerica(e.descricao) collate public.alfanumerica, e.descricao collate public.alfanumerica, e.id
$function$;

revoke execute on function public.buscar_estoque(text, text, integer, integer, integer[], integer[]) from public, anon;
grant execute on function public.buscar_estoque(text, text, integer, integer, integer[], integer[]) to authenticated, service_role;

notify pgrst, 'reload schema';
