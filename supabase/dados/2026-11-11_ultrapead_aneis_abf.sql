-- 11/11/2026 — pedido do Victor: preencher os vazios e criar as medidas que faltam (ULTRA PEAD e ANEL ABF),
-- sem mexer nos valores que já existiam. Rodado uma vez no Supabase (dados, não estrutura).
begin;

-- 1) ULTRA PEAD (adaptador FoFo flange × PEAD, PAM ULTRAPEAD_R08): a medida do PEAD entra no nome,
--    porque alguns DN têm duas medidas (ex.: DN 100 × 110 e DN 100 × 125). Valores não mudam.
with m(codigo, dn, pead, sap) as (values
  ('ULTRAPE-0034', 50, 63, '351707'), ('ULTRAPE-0035', 60, 75, '351708'), ('ULTRAPE-0036', 80, 90, '351709'),
  ('ULTRAPE-0037', 100, 110, '351710'), ('ULTRAPE-0038', 125, 125, '351712'), ('ULTRAPE-0033', 150, 160, '351714'),
  ('ULTRAPE-0039', 200, 200, '351716'), ('ULTRAPE-0040', 250, 250, '351718'), ('ULTRAPE-0041', 300, 315, '351720'))
update public.produtos p
set descricao = format('ULTRA PEAD - DN %s X %s', m.dn, m.pead), medida = format('%sX%s', m.dn, m.pead), codigo_sap = m.sap
from m where p.codigo = m.codigo and p.dn = m.dn;

-- 2) ULTRA PEAD: os 5 cadastros vazios ("ULTRA PEAD - DN") viram as medidas que faltavam, com o custo
--    da tabela PAM CIF 001-002 de 01/09/2026 (a mesma de onde vieram os outros ULTRA PEAD).
with n(codigo, dn, pead, sap, custo) as (values
  ('ULTRAPE-0042', 100, 125, '351711', 627.39), ('ULTRAPE-0043', 125, 140, '351713', 752.87),
  ('ULTRAPE-0044', 150, 180, '351715', 912.28), ('ULTRAPE-0045', 200, 225, '351717', 953.36),
  ('ULTRAPE-0046', 250, 280, '351719', 1415.58)),
upd as (
  update public.produtos p
  set descricao = format('ULTRA PEAD - DN %s X %s', n.dn, n.pead), medida = format('%sX%s', n.dn, n.pead), dn = n.dn, codigo_sap = n.sap
  from n where p.codigo = n.codigo and p.dn is null and p.descricao = 'ULTRA PEAD - DN'
  returning p.id, n.sap, n.custo, n.dn, n.pead)
insert into public.custos (produto_id, custo_com_ipi, fonte, origem_id)
select id, custo, format('PAM tabela CIF 001-002 (01/09/2026) — ADP ULTRAPEAD_R08 %s %s, cód. SAP %s', dn, pead, sap), format('PAM-CIF-001-002:%s', sap)
from upd;

-- 3) ANEL ABF: DN que faltavam, com o custo do orçamento CBI nº 5642 (01/10/2026; IPI isento, frete FOB).
with a(dn, medida_cbi, custo) as (values
  (50, '55 x 97 x 3 mm', 2.10), (75, '80 x 126 x 3 mm', 2.30), (800, '805 x 904 x 5 mm', 169.90),
  (900, '905 x 1004 x 5 mm', 179.90), (1000, '1005 x 1111 x 5 mm', 189.90), (1200, '1205 x 1330 x 5 mm', 229.90)),
novo as (
  insert into public.produtos (codigo, categoria_id, descricao, unidade, tipo, modelo, medida, dn)
  select left(md5('ANEL ABF DN ' || a.dn), 8), (select id from public.categorias where nome = 'ANEL ABF'),
         format('ANEL ABF DN %s', a.dn), 'UN', 'ANEL', 'ANEL ABF', format('DN %s', a.dn), a.dn
  from a
  where not exists (select 1 from public.produtos x join public.categorias k on k.id = x.categoria_id where k.nome = 'ANEL ABF' and x.dn = a.dn)
  returning id, dn)
insert into public.custos (produto_id, custo_com_ipi, fonte, origem_id)
select novo.id, a.custo, format('CBI orçamento nº 5642 (01/10/2026) — ARRUELA DE BORRACHA %sMM %s (IPI isento, frete FOB)', a.dn, a.medida_cbi),
       format('CBI-5642:DN%s', a.dn)
from novo join a on a.dn = novo.dn;

-- Conferência
select json_build_object(
  'ultrapead', (select json_agg(json_build_object('cod', p.codigo, 'desc', p.descricao, 'sap', p.codigo_sap, 'custo', e.valor_unitario) order by p.dn, p.medida)
                from public.produtos p join public.categorias k on k.id = p.categoria_id left join public.estoque_valorizado e on e.id = p.id where k.nome = 'ULTRA PEAD'),
  'aneis', (select json_agg(json_build_object('cod', p.codigo, 'desc', p.descricao, 'custo', e.valor_unitario) order by p.dn)
            from public.produtos p join public.categorias k on k.id = p.categoria_id left join public.estoque_valorizado e on e.id = p.id where k.nome = 'ANEL ABF'));
commit;
