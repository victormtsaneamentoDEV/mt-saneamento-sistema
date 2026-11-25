-- JÁ APLICADO em 25/11/2026. Não rodar de novo.
-- Victor (WhatsApp): "9 hidrantes; FC 150 18, 100 28, 80 7, 200 5, 300 1, 400 2, 500 1, 600 1". Nada disso estava
-- cadastrado. Confirmou: hidrante = PAM HCS10 DN 100; flange cega = PN 10 SP (sem pintura). Custo = PAM CIF tabela 7.
begin;
insert into public.categorias (nome) select x from (values ('FLANGE CEGO'), ('HIDRANTE')) v(x)
 where not exists (select 1 from public.categorias c where c.nome = v.x);
create temp table novos (sap text, descricao text, cat text, dn int, pn text, qtd numeric) on commit drop;
insert into novos values
  ('312866', 'HIDRANTE DE COLUNA HCS10 DN 100', 'HIDRANTE', 100, null, 9),
  ('318719', 'FLANGE CEGO PN 10 DN 80', 'FLANGE CEGO', 80, '10/16', 7),
  ('325979', 'FLANGE CEGO PN 10 DN 100', 'FLANGE CEGO', 100, '10/16', 28),
  ('328778', 'FLANGE CEGO PN 10 DN 150', 'FLANGE CEGO', 150, '10/16', 18),
  ('318720', 'FLANGE CEGO PN 10 DN 200', 'FLANGE CEGO', 200, '10', 5),
  ('318722', 'FLANGE CEGO PN 10 DN 300', 'FLANGE CEGO', 300, '10', 1),
  ('342094', 'FLANGE CEGO PN 10 DN 400', 'FLANGE CEGO', 400, '10', 2),
  ('343682', 'FLANGE CEGO PN 10 DN 500', 'FLANGE CEGO', 500, '10', 1),
  ('343851', 'FLANGE CEGO PN 10 DN 600', 'FLANGE CEGO', 600, '10', 1);
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn, aliquota_ipi, estoque_minimo)
select n.sap, n.sap, n.descricao, 'UN', c.id, n.dn, n.pn, 0.0325, 5
  from novos n join public.categorias c on c.nome = n.cat
 where not exists (select 1 from public.produtos p where p.codigo_sap = n.sap and p.excluido_em is null);
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select p.id, null, i.preco_com_ipi, 'PAM tabela CIF 001-002 (01/09/2026) — ' || i.descricao || ', cód. ' || i.codigo,
       'e7c76f8e-9885-429a-bd17-a3761c36b594', 'TABELA-7:' || i.codigo || ':UN:' || left(p.id::text, 8)
  from novos n join public.produtos p on p.codigo_sap = n.sap and p.excluido_em is null
  join public.tabelas_preco_itens i on i.tabela_id = 7 and i.codigo = n.sap
 where not exists (select 1 from public.custos_vigentes v where v.produto_id = p.id);
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id)
select p.id, 1, 'INICIAL', n.qtd, 'Victor 25/11/2026: ' || n.qtd || ' ' || n.descricao, 'e7c76f8e-9885-429a-bd17-a3761c36b594'
  from novos n join public.produtos p on p.codigo_sap = n.sap and p.excluido_em is null
 where not exists (select 1 from public.movimentos m where m.produto_id = p.id);
commit;
