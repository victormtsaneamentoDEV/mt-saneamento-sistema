-- Itens em revisão escondidos do estoque (Victor, 23/11/2026: "esses itens que estão em revisão, oculte do estoque;
-- deixa apenas em pendências do cadastro; quando chegarem a gente coloca lá manualmente").
--   * buscar_estoque: em_revisao só aparece com filtro REVISAO (Pendências → Em revisão); some da lista, da busca e
--     do seletor de produto.
--   * corrigir_saldo: corrigiu o saldo de um item em revisão de saldo → sai da revisão (volta para o estoque).
--   * Sair da revisão à mão: caixa "Em revisão" no Ajuste do produto (cadastro).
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
    -- Em revisão fica fora do estoque e das buscas; aparece só em Pendências → Em revisão (Victor, 23/11/2026).
    and (not coalesce(e.em_revisao, false) or filtro = 'REVISAO')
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

create or replace function public.corrigir_saldo(produto uuid, saldos jsonb, motivo text)
returns integer
language plpgsql security invoker set search_path = public as $$
declare
  item jsonb;
  atual numeric;
  novo numeric;
  m smallint;
  n integer := 0;
  g uuid := extensions.gen_random_uuid();
begin
  if not public.tem_papel('admin', 'gerente', 'estoque') then
    raise exception 'Só Admin, Gerente e Estoque corrigem saldo.' using errcode = 'insufficient_privilege';
  end if;
  if coalesce(length(trim(motivo)), 0) < 3 then
    raise exception 'Escreva o motivo da correção.' using errcode = 'invalid_parameter_value';
  end if;
  if not exists (select 1 from public.produtos p where p.id = produto and p.excluido_em is null) then
    raise exception 'Produto não encontrado.' using errcode = 'no_data_found';
  end if;
  for item in select value from jsonb_array_elements(saldos) loop
    m := (item ->> 'marca_id')::smallint;
    novo := (item ->> 'saldo')::numeric;
    if novo is null or novo < 0 then
      raise exception 'Saldo inválido (use 0 ou mais).' using errcode = 'invalid_parameter_value';
    end if;
    if not exists (select 1 from public.marcas where id = m) then
      raise exception 'Marca não encontrada.' using errcode = 'invalid_parameter_value';
    end if;
    select coalesce(sum(public.sinal_movimento(mv.tipo) * mv.quantidade), 0) into atual
      from public.movimentos mv where mv.produto_id = produto and mv.marca_id = m;
    if novo <> atual then
      insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, grupo)
      values (produto, m, case when novo > atual then 'AJUSTE_ENTRADA' else 'AJUSTE_SAIDA' end::public.tipo_movimento,
              abs(novo - atual), 'Correção de saldo: ' || trim(motivo), g);
      n := n + 1;
    end if;
  end loop;
  -- Item em revisão de saldo: com o saldo corrigido, sai da revisão e volta para a lista do estoque.
  if n > 0 then
    update public.produtos set em_revisao = false, obs_revisao = null
     where id = produto and em_revisao and coalesce(obs_revisao, '') ilike '%saldo%';
  end if;
  return n;
end $$;

notify pgrst, 'reload schema';
