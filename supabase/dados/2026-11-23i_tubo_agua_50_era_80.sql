-- JÁ APLICADO em 23/11/2026. Não rodar de novo.
-- Victor: "o tubo água DN 50 tá errado, é DN 80 água". Mesmo produto (saldo 576 M fica): DN 80, descrição,
-- código SAP PAM TUBO TK9JGSAZ 80 6000 (E341279-02; o gatilho troca o código) e custo por metro da PAM CIF (id 7).
begin;
update public.produtos set dn = 80, codigo_sap = 'E341279-02',
       descricao = 'TUBO PONTA E BOLSA K9 JGS ÁGUA DN 80 (BARRAS DE 6 M)'
 where codigo = 'TUBOAGUA-0050' and excluido_em is null
   and not exists (select 1 from public.produtos q where q.codigo_sap = 'E341279-02' and q.excluido_em is null);
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select p.id, null, i.preco_com_ipi, 'PAM tabela CIF 001-002 (01/09/2026) — ' || i.descricao || ', cód. ' || i.codigo || ' (por metro)',
       'e7c76f8e-9885-429a-bd17-a3761c36b594', 'TABELA-7:' || i.codigo || ':M:' || left(p.id::text, 8)
  from public.produtos p join public.tabelas_preco_itens i on i.tabela_id = 7 and i.codigo = p.codigo_sap
 where p.codigo_sap = 'E341279-02' and p.excluido_em is null
   and not exists (select 1 from public.custos_vigentes v where v.produto_id = p.id);
select p.codigo, p.descricao, p.dn, p.unidade, (select sum(saldo) from public.saldos_marca s where s.produto_id = p.id) saldo,
       (select custo_com_ipi from public.custos_vigentes v where v.produto_id = p.id) custo
  from public.produtos p where p.codigo_sap = 'E341279-02';
commit;
