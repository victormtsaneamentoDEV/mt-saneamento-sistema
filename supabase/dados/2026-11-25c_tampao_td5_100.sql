-- JÁ APLICADO em 25/11/2026. Não rodar de novo.
-- Victor (WhatsApp, foto): "tem 38 desses tampão T5 DN 100". Não estava cadastrado → PAM "TPÃO TAMPÃO_TD5 100"
-- (cód. 300781, tabela CIF 7, IPI 6,5%), categoria TAMPÃO.
begin;
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, aliquota_ipi, estoque_minimo)
select '300781', '300781', 'TAMPÃO T5 (TD5) PAM DN 100', 'UN', c.id, 100, 0.065, 5
  from public.categorias c where c.nome = 'TAMPÃO'
   and not exists (select 1 from public.produtos p where p.codigo_sap = '300781' and p.excluido_em is null);
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select p.id, null, i.preco_com_ipi, 'PAM tabela CIF 001-002 (01/09/2026) — ' || i.descricao || ', cód. ' || i.codigo,
       'e7c76f8e-9885-429a-bd17-a3761c36b594', 'TABELA-7:' || i.codigo || ':UN:' || left(p.id::text, 8)
  from public.produtos p join public.tabelas_preco_itens i on i.tabela_id = 7 and i.codigo = p.codigo_sap
 where p.codigo_sap = '300781' and p.excluido_em is null and not exists (select 1 from public.custos_vigentes v where v.produto_id = p.id);
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id)
select p.id, 1, 'INICIAL', 38, 'Victor 25/11/2026: 38 tampões T5 DN 100 (foto)', 'e7c76f8e-9885-429a-bd17-a3761c36b594'
  from public.produtos p where p.codigo_sap = '300781' and p.excluido_em is null
   and not exists (select 1 from public.movimentos m where m.produto_id = p.id);
commit;
