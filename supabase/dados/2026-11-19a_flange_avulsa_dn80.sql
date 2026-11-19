-- JÁ APLICADO em 19/11/2026 (1 produto). Não rodar de novo.
-- Victor: "cadastre a flange avulsa PN 10 DN 80". PAM FA.10/16/25/40_SP 80 (com furação, cód. 337767; a mesma peça
-- serve PN 10/16/25/40), categoria FLANGE AVULSO, custo da tabela PAM CIF vigente (id 7). Sem estoque (nenhuma quantidade
-- informada). Código do produto = SAP (gatilho).
begin;
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn)
select '337767', '337767', 'FLANGE AVULSO PN 10 DN 80', 'UN', c.id, 80, '10/16/25/40'
  from public.categorias c
 where c.nome = 'FLANGE AVULSO'
   and not exists (select 1 from public.produtos p where (p.codigo = '337767' or p.codigo_sap = '337767') and p.excluido_em is null);
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select p.id, null, i.preco_com_ipi, 'PAM tabela CIF 001-002 (01/09/2026) — ' || i.descricao || ', cód. ' || i.codigo,
       'e7c76f8e-9885-429a-bd17-a3761c36b594', 'TABELA-7:' || i.codigo || ':' || left(p.id::text, 8)
  from public.produtos p join public.tabelas_preco_itens i on i.tabela_id = 7 and i.codigo = p.codigo_sap
 where p.codigo_sap = '337767' and p.excluido_em is null
   and not exists (select 1 from public.custos_vigentes c where c.produto_id = p.id and c.marca_id is null and c.custo_com_ipi = i.preco_com_ipi);
select json_agg(x) from (select p.codigo, p.descricao, p.dn, p.pn, c.nome categoria,
  (select custo_com_ipi from public.custos_vigentes v where v.produto_id = p.id and v.marca_id is null) custo,
  public.produto_flange(80, 10) = p.id acha_pn10, public.produto_flange(80, 16) = p.id acha_pn16
  from public.produtos p join public.categorias c on c.id = p.categoria_id where p.codigo_sap = '337767') x;
commit;
