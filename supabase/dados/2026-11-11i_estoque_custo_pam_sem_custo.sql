-- Estoque × orçamento (Victor, 11/11/2026): os custos do estoque já são os da tabela PAM CIF 001-002 (01/09/2026)
-- — conferido produto a produto (258 ligados ao código PAM pelo custo + DN + nome; diferença total R$ 0,49 de arredondamento).
-- Aqui só os produtos COM SALDO e SEM CUSTO que têm equivalente certo na tabela PAM vigente ganham o custo dela.
-- Ficam sem custo (sem equivalente seguro): VBW alavanca, VTF em Y DN 50, volantes 65/85 e 300, redução exc. 300×100,
-- redução PB 160×150, Ultralink 75/125, Euro 25 DN 75; e os que não são PAM (parafuso T, anel junta mecânica, medidor de gás,
-- união/luva flexível, pedestal).
begin;
with m(prod, pam) as (values
  ('CURVA C/ P FF -DN 100', 'CURVA-PÉ-FLS CP90FF.10/16 100'),
  ('CURVA C/ P FF -DN 150', 'CURVA-PÉ-FLS CP90FF.10/16 150'),
  ('CURVA C/ P FF -DN 200', 'CURVA-PÉ-FLS CP90FF.10 200'),
  ('CURVA C/ P FF -DN 250', 'CURVA-PÉ-FLS CP90FF.10 250'),
  ('CURVA C/ P FF -DN 300', 'CURVA-PÉ-FLS CP90FF.10 300'),
  ('CURVA C11 FF- DN150', 'CURVA-FLS C11FF.10/16 150'),
  ('CURVA C22 FF - DN 250', 'CURVA-FLS C22FF.10 250'),
  ('CURVA C22 FF - DN 300', 'CURVA-FLS C22FF.10 300'),
  ('CURVA C90 JGS - DN 250', 'CURVA-BOL C90JGS_NG 250'),
  ('CURVA C90 JGS - DN 300', 'CURVA-BOL C90JGS 300'),
  ('REDUÇÃO FLANGEADA EXCÊNTRICA PN 10/16 - 150X85', 'REDUÇÃO-EXC-FLS REFF.10/16 150 80'),
  ('ULTRALINK TIPO C', 'LUVA ULTRALINKNGC.16 80')),
alvo as (
  select p.id, m.pam, v.codigo, v.preco_com_ipi
  from m
  join public.produtos p on p.descricao = m.prod and p.ativo
  join public.precos_vigentes v on v.marca = 'PAM' and v.modalidade = 'CIF' and v.descricao = m.pam
  where not exists (select 1 from public.custos_vigentes cv where cv.produto_id = p.id))
insert into public.custos (produto_id, custo_com_ipi, fonte, origem_id)
select id, preco_com_ipi, format('PAM tabela CIF 001-002 (01/09/2026) — %s, cód. %s', pam, codigo), format('PAM-CIF-001-002:%s', codigo)
from alvo;
select json_build_object(
  'custos_novos', (select count(*) from public.custos where origem_id like 'PAM-CIF-001-002:%' and fonte like 'PAM tabela CIF 001-002 (01/09/2026) — %' and criado_em > now() - interval '1 minute'),
  'valor_estoque', (select round(sum(valor_total), 2) from public.estoque_valorizado),
  'itens_com_saldo_sem_custo', (select count(*) from public.estoque_valorizado where saldo > 0 and valor_unitario is null));
commit;
