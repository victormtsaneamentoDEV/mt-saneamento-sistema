-- JÁ APLICADO em 26/11/2026. Não rodar de novo.
-- Victor: "coloca 7 tubo agua dn 350 no sistema" → não existia; cadastrado como os outros tubos de água (em METRO,
-- barra de 6 M): 7 barras = 42 M. Custo = PAM CIF tabela 7, TUBO TK9JGSAZ 350 6000 (preço por metro).
begin;
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, aliquota_ipi, estoque_minimo)
select 'E341283-02', 'E341283-02', 'TUBO PONTA E BOLSA K9 JGS ÁGUA DN 350 (BARRAS DE 6 M)', 'M', c.id, 350, 0.0325, 30
  from public.categorias c where c.nome = 'TUBO ÁGUA K9 JGS'
   and not exists (select 1 from public.produtos p where p.codigo_sap = 'E341283-02' and p.excluido_em is null);
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select p.id, null, i.preco_com_ipi, 'PAM tabela CIF 001-002 (01/09/2026) — ' || i.descricao || ', cód. ' || i.codigo || ' (por metro)',
       'e7c76f8e-9885-429a-bd17-a3761c36b594', 'TABELA-7:' || i.codigo || ':M:' || left(p.id::text, 8)
  from public.produtos p join public.tabelas_preco_itens i on i.tabela_id = 7 and i.codigo = p.codigo_sap
 where p.codigo_sap = 'E341283-02' and p.excluido_em is null and not exists (select 1 from public.custos_vigentes v where v.produto_id = p.id);
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id)
select p.id, 1, 'INICIAL', 42, 'Victor 26/11/2026: 7 barras de tubo água DN 350 (7 × 6 M)', 'e7c76f8e-9885-429a-bd17-a3761c36b594'
  from public.produtos p where p.codigo_sap = 'E341283-02' and p.excluido_em is null
   and not exists (select 1 from public.movimentos m where m.produto_id = p.id);
commit;
