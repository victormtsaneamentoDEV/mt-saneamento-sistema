-- JÁ APLICADO em 24/11/2026. Não rodar de novo.
-- Victor: "coloque 5 tubo de esgoto dn 200 no sistema e 1 curva c45 de dn 500" (confirmou: 5 barras = 30 M; curva JGS).
begin;
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, aliquota_ipi, estoque_minimo)
select 'E320759-01', 'E320759-01', 'TUBO PONTA E BOLSA K9 ESGOTO DN 200 (BARRAS DE 6 M)', 'M', c.id, 200, 0.0325, 30
  from public.categorias c where c.nome = 'TUBO ESGOTO K9'
   and not exists (select 1 from public.produtos p where p.codigo_sap = 'E320759-01' and p.excluido_em is null);
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select p.id, null, i.preco_com_ipi, 'PAM tabela CIF 001-002 (01/09/2026) — ' || i.descricao || ', cód. ' || i.codigo || ' (por metro)',
       'e7c76f8e-9885-429a-bd17-a3761c36b594', 'TABELA-7:' || i.codigo || ':M:' || left(p.id::text, 8)
  from public.produtos p join public.tabelas_preco_itens i on i.tabela_id = 7 and i.codigo = p.codigo_sap
 where p.codigo_sap = 'E320759-01' and not exists (select 1 from public.custos_vigentes v where v.produto_id = p.id);
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id)
select p.id, 1, 'INICIAL', 30, 'Victor 24/11/2026: 5 barras de tubo esgoto DN 200 (5 × 6 M)', 'e7c76f8e-9885-429a-bd17-a3761c36b594'
  from public.produtos p where p.codigo_sap = 'E320759-01' and not exists (select 1 from public.movimentos m where m.produto_id = p.id);
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id)
select p.id, 1, 'AJUSTE_ENTRADA', 1, 'Victor 24/11/2026: +1 curva C45 JGS DN 500', 'e7c76f8e-9885-429a-bd17-a3761c36b594'
  from public.produtos p where p.codigo = 'E334747-01';
select p.codigo, p.descricao, p.unidade, (select sum(saldo) from public.saldos_marca s where s.produto_id = p.id) saldo,
       (select custo_com_ipi from public.custos_vigentes v where v.produto_id = p.id and v.marca_id is null) custo
  from public.produtos p where p.codigo in ('E320759-01', 'E334747-01');
commit;
