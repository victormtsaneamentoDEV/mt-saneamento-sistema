-- Consultas usadas pelas telas da Fase 1.

-- 1) valor_total fica NULO quando não há custo visível (produto sem valor, ou papel que não vê custo).
--    Assim a soma nunca mostra "R$ 0,00" enganoso para quem não pode ver custo.
create or replace view public.estoque_valorizado with (security_invoker = true) as
select e.*,
  cv.custo_com_ipi as valor_unitario,
  round(e.saldo * cv.custo_com_ipi, 2) as valor_total
from public.estoque_produtos e
left join lateral (
  select v.custo_com_ipi
  from public.custos_vigentes v
  where v.produto_id = e.id
  order by (v.marca_id is null) desc, v.custo_com_ipi desc
  limit 1
) cv on true;

-- 2) Busca do estoque: ignora acento e maiúsculas; várias palavras = todas precisam aparecer
--    (código, código SAP, descrição, categoria ou medida). Filtro:
--    NEGATIVO | ZERADO | REPOR | OK | SEM_VALOR | REVISAO. Paginação pela API (range + count).
create or replace function public.buscar_estoque(
  termo text default null,
  filtro text default null,
  categoria_filtro integer default null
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
  order by e.categoria, e.descricao
$$;

-- 3) Resumo para a tela inicial. Valores em R$ só aparecem para quem vê custo.
create or replace function public.resumo_estoque()
returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'produtos',     count(*),
    'com_estoque',  count(*) filter (where e.saldo > 0),
    'zerados',      count(*) filter (where e.status = 'ZERADO'),
    'repor',        count(*) filter (where e.status = 'REPOR'),
    'negativos',    count(*) filter (where e.status = 'NEGATIVO' or e.tem_marca_negativa),
    'em_revisao',   count(*) filter (where e.em_revisao),
    'unidades',     coalesce(sum(e.saldo), 0),
    've_custo',     public.tem_papel('admin', 'gerente', 'vendas', 'leitura'),
    'sem_valor',    case when public.tem_papel('admin', 'gerente', 'vendas', 'leitura')
                         then count(*) filter (where e.valor_unitario is null) end,
    'valor',        case when public.tem_papel('admin', 'gerente', 'vendas', 'leitura')
                         then coalesce(sum(e.valor_total), 0) end
  )
  from public.estoque_valorizado e
  join public.produtos p on p.id = e.id
  where p.ativo
$$;

-- 4) Histórico de um produto com o NOME de quem lançou (perfis só deixa ver o próprio,
--    por isso a função busca o nome com privilégio, mas só para usuário ativo).
create or replace function public.historico_produto(produto uuid, limite integer default 100)
returns table (
  id uuid, ocorrido_em timestamptz, tipo public.tipo_movimento, quantidade numeric, marca text,
  motivo text, documento text, observacoes text, autor text
)
language plpgsql stable security definer set search_path = public as $$
begin
  if public.papel_atual() is null then
    raise exception 'Acesso negado' using errcode = 'insufficient_privilege';
  end if;
  return query
    select m.id, m.ocorrido_em, m.tipo, m.quantidade, ma.nome, m.motivo, m.documento, m.observacoes,
           coalesce(pf.nome, m.responsavel_legado, 'Importação')
    from public.movimentos m
    join public.marcas ma on ma.id = m.marca_id
    left join public.perfis pf on pf.id = m.usuario_id
    where m.produto_id = produto
    order by m.ocorrido_em desc, m.criado_em desc
    limit greatest(1, least(limite, 500));
end $$;

revoke execute on function public.buscar_estoque(text, text, integer) from public, anon;
revoke execute on function public.resumo_estoque() from public, anon;
revoke execute on function public.historico_produto(uuid, integer) from public, anon;
grant execute on function public.buscar_estoque(text, text, integer) to authenticated;
grant execute on function public.resumo_estoque() to authenticated;
grant execute on function public.historico_produto(uuid, integer) to authenticated;
