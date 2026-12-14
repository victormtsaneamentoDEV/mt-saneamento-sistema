-- Estoque ao lado do item também para item avulso/importado (Victor, 14/12/2026: "pq n tá mais mostrando os itens q a
-- gente tem em estoque no orçamento?"): sem produto/código, liga pelo nome igual ao da tabela PAM ou do cadastro.
create or replace function public.estoque_itens_orcamento(orc bigint)
 returns table(item_id bigint, produto_id uuid, codigo text, saldo numeric, disponivel numeric)
 language sql stable set search_path to 'public'
as $f$
  with i as materialized (
    select id, produto_id, codigo_fornecedor, upper(regexp_replace(trim(descricao), '\s+', ' ', 'g')) nome
      from public.orcamento_itens where orcamento_id = orc),
  tab as materialized (
    select distinct on (n) n, t.codigo from (
      select upper(regexp_replace(trim(descricao), '\s+', ' ', 'g')) n, codigo from public.precos_vigentes
       where marca = 'PAM' and modalidade = 'CIF') t
     where n in (select nome from i where codigo_fornecedor is null and produto_id is null)),
  prod as materialized (
    select distinct on (n) n, id from (
      select upper(regexp_replace(trim(descricao), '\s+', ' ', 'g')) n, id from public.produtos
       where ativo and excluido_em is null) p
     where n in (select nome from i where produto_id is null)),
  i2 as materialized (
    select i.id, i.produto_id, i.nome, coalesce(i.codigo_fornecedor, tab.codigo) cod
      from i left join tab on tab.n = i.nome),
  sp as materialized (select p.id, p.codigo_sap from public.produtos p where p.ativo and p.codigo_sap is not null),
  pint as materialized (
    select x.codigo_sp, x.codigo from public.pam_pintadas((select array_agg(codigo_sap) from sp), 'CIF') x
     where x.codigo in (select cod from i2)),
  liga as (
    select i2.id, coalesce(i2.produto_id,
             (select sp.id from sp where sp.codigo_sap = i2.cod limit 1),
             (select sp.id from pint join sp on sp.codigo_sap = pint.codigo_sp where pint.codigo = i2.cod limit 1),
             (select prod.id from prod where prod.n = i2.nome)) pid
      from i2)
  select liga.id, liga.pid, p.codigo, coalesce(sum(d.saldo), 0), coalesce(sum(d.disponivel), 0)
    from liga join public.produtos p on p.id = liga.pid
    left join public.disponibilidade d on d.produto_id = liga.pid
   group by liga.id, liga.pid, p.codigo
$f$;
