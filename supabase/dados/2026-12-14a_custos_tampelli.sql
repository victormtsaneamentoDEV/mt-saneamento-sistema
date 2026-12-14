-- JÁ APLICADO em 14/12/2026 (Victor: "pode gravar os custos").
-- Custos do orçamento Tampelli DAV 12005 (22/10/2026, FOB-SP): joelho J87SBB e anel AFLEX.
insert into custos(produto_id,custo_com_ipi,fonte,usuario_id)
select p.id, v.c, 'Tampelli · orçamento (DAV) 12005 de 22/10/2026 · '||v.ref||' · FOB-SP', 'e7c76f8e-9885-429a-bd17-a3761c36b594'
from (values ('J87SBB-050',46.90,'JOELHO 87 30 - HL 50'),('J87SBB-100',102.69,'JOELHO 87 30 - HL 100'),
             ('AFLEX-050',4.08,'ANEL DE BORR.FLEX/SMU 50MM'),('AFLEX-075',4.81,'ANEL DE BORR.FLEX/SMU 75MM'),
             ('AFLEX-100',5.37,'ANEL DE BORR.FLEX/SMU 100MM')) v(cod,c,ref)
join produtos p on p.codigo=v.cod;
