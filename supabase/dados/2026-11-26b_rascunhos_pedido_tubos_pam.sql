-- JÁ APLICADO em 26/11/2026. Não rodar de novo.
-- Victor (papel): pedido de compra PAM de tubos ponta-bolsa, separado em ÁGUA e ESGOTO, como RASCUNHO para analisar.
-- Água 150 = 600 m, 200 = 72, 250 = 30, 300 = 96, 600 = 36 (R$ 271.481,67); Esgoto 100 = 300, 150 = 360, 200 = 120,
-- 300 = 66 (R$ 237.870,07). Preço por metro = o do papel (Victor: "valores do papel"): desconto do pedido 25% (água) /
-- 30% (esgoto) e, onde o papel difere (água 150, 200 e 600), desconto próprio do item. Tubos água 150 e esgoto 150 não
-- existiam no estoque: cadastrados em METRO como os outros.
begin;
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, aliquota_ipi, estoque_minimo)
select n.sap, n.sap, n.descricao, 'M', c.id, 150, 0.0325, 30
  from (values ('E339770-02', 'TUBO PONTA E BOLSA K9 JGS ÁGUA DN 150 (BARRAS DE 6 M)', 'TUBO ÁGUA K9 JGS'),
               ('E300969-01', 'TUBO PONTA E BOLSA K9 ESGOTO DN 150 (BARRAS DE 6 M)', 'TUBO ESGOTO K9')) n(sap, descricao, cat)
  join public.categorias c on c.nome = n.cat
 where not exists (select 1 from public.produtos p where p.codigo_sap = n.sap and p.excluido_em is null);
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select p.id, null, i.preco_com_ipi, 'PAM tabela CIF 001-002 (01/09/2026) — ' || i.descricao || ', cód. ' || i.codigo || ' (por metro)',
       'e7c76f8e-9885-429a-bd17-a3761c36b594', 'TABELA-7:' || i.codigo || ':M:' || left(p.id::text, 8)
  from public.produtos p join public.tabelas_preco_itens i on i.tabela_id = 7 and i.codigo = p.codigo_sap
 where p.codigo_sap in ('E339770-02', 'E300969-01') and p.excluido_em is null
   and not exists (select 1 from public.custos_vigentes v where v.produto_id = p.id);

create temp table papel (grupo text, ordem int, sap text, metros numeric, total numeric) on commit drop;
insert into papel values
  ('ÁGUA', 1, 'E339770-02', 600, 134298.00), ('ÁGUA', 2, 'E341281-02', 72, 23584.02), ('ÁGUA', 3, 'E339397-03', 30, 13237.65),
  ('ÁGUA', 4, 'E341282-02', 96, 51116.40), ('ÁGUA', 5, 'E341169-02', 36, 49305.60),
  ('ESGOTO', 1, 'E300962-01', 300, 66454.20), ('ESGOTO', 2, 'E300969-01', 360, 95889.32), ('ESGOTO', 3, 'E320759-01', 120, 40139.40),
  ('ESGOTO', 4, 'E300992-01', 66, 35287.89);
create temp table cab on commit drop as
  select g.grupo, g.desc_pedido from (values ('ÁGUA', 0.25::numeric), ('ESGOTO', 0.30::numeric)) g(grupo, desc_pedido);
create temp table novas (grupo text, id bigint) on commit drop;
with ins as (
  insert into public.compras (fornecedor, observacoes, status, desconto, criado_por)
  select 'PAM', 'Tubos ponta-bolsa ' || cab.grupo || ' (rascunho para analisar — papel do Victor, 26/11/2026)', 'RASCUNHO', cab.desc_pedido,
         'e7c76f8e-9885-429a-bd17-a3761c36b594'
    from cab order by cab.grupo
  returning id, observacoes)
insert into novas select case when observacoes like '%ÁGUA%' then 'ÁGUA' else 'ESGOTO' end, id from ins;
insert into public.compra_itens (compra_id, ordem, produto_id, marca_id, quantidade, custo_com_ipi, desconto)
select n.id, pa.ordem, p.id, (select id from public.marcas where nome = 'PAM'), pa.metros,
       round(t.preco_com_ipi * (1 - coalesce(x.d_item, cab.desc_pedido)), 4), x.d_item
  from papel pa
  join novas n on n.grupo = pa.grupo
  join cab on cab.grupo = pa.grupo
  join public.produtos p on p.codigo_sap = pa.sap and p.excluido_em is null
  join public.tabelas_preco_itens t on t.tabela_id = 7 and t.codigo = pa.sap
  cross join lateral (select case when abs((1 - pa.total / pa.metros / t.preco_com_ipi) - cab.desc_pedido) < 0.0001 then null
                                  else round(1 - pa.total / pa.metros / t.preco_com_ipi, 8) end d_item) x;
commit;
