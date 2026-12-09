-- Estoque disponível ao lado de cada item do orçamento (Victor, 09/12/2026: "deixa ali do lado a quantidade que a
-- gente tem disponível em estoque"). Liga o item ao produto: produto_id (item do estoque) → código SAP igual
-- (item da tabela PAM) → par pintada/SP da PAM (o orçamento usa a pintada; o estoque tem a SP).
-- Disponível = saldo − reservado para pedidos, somando todas as marcas. Respeita o RLS de quem consulta.
create or replace function public.estoque_itens_orcamento(orc bigint)
returns table(item_id bigint, produto_id uuid, codigo text, saldo numeric, disponivel numeric)
language sql stable set search_path = public as $$
  with i as materialized (select id, produto_id, codigo_fornecedor from public.orcamento_itens where orcamento_id = orc),
  sp as materialized (select p.id, p.codigo_sap from public.produtos p where p.ativo and p.codigo_sap is not null),
  pint as materialized (
    select x.codigo_sp, x.codigo from public.pam_pintadas((select array_agg(codigo_sap) from sp), 'CIF') x
     where x.codigo in (select codigo_fornecedor from i)),
  liga as (
    select i.id, coalesce(i.produto_id,
             (select sp.id from sp where sp.codigo_sap = i.codigo_fornecedor limit 1),
             (select sp.id from pint join sp on sp.codigo_sap = pint.codigo_sp where pint.codigo = i.codigo_fornecedor limit 1)) pid
      from i)
  select liga.id, liga.pid, p.codigo, coalesce(sum(d.saldo), 0), coalesce(sum(d.disponivel), 0)
    from liga join public.produtos p on p.id = liga.pid
    left join public.disponibilidade d on d.produto_id = liga.pid
   group by liga.id, liga.pid, p.codigo
$$;
revoke execute on function public.estoque_itens_orcamento(bigint) from public, anon;
grant execute on function public.estoque_itens_orcamento(bigint) to authenticated;
