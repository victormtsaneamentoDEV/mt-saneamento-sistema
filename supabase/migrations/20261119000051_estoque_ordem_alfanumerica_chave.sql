-- Estoque em ordem alfanumérica de verdade (Victor, 19/11/2026: "arrume o estoque por ordem alfanumérica"). A ordem já era
-- alfanumérica pela descrição, mas descrições escritas de jeitos diferentes ficavam em blocos separados: "CURVA C90 FF - DN 350"
-- vinha antes de "CURVA C90 FF- DN 50" e "CURVA C 11" separado de "CURVA C11". A chave de ordenação ignora acento, hífen,
-- pontuação e espaços repetidos e junta letra com o número seguinte ("C 11" = "C11", "DN 100" = "DN100"). As descrições não mudam.
create or replace function public.chave_alfanumerica(texto text)
returns text
language sql immutable parallel safe set search_path = '' as $$
  select trim(regexp_replace(
           regexp_replace(public.normalizar(texto), '[^a-z0-9/,.]+', ' ', 'g'),
           '([a-z]) (?=[0-9])', '\1', 'g'))
$$;

CREATE OR REPLACE FUNCTION public.buscar_estoque(termo text DEFAULT NULL::text, filtro text DEFAULT NULL::text, categoria_filtro integer DEFAULT NULL::integer, marca_filtro integer DEFAULT NULL::integer)
 RETURNS SETOF estoque_valorizado
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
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
  -- Chave sem hífens/espaços repetidos e com "C 11" = "C11" (Victor, 19/11/2026: "arrume o estoque por ordem alfanumérica").
  order by public.chave_alfanumerica(e.descricao) collate public.alfanumerica, e.descricao collate public.alfanumerica, e.id
$function$;

notify pgrst, 'reload schema';
