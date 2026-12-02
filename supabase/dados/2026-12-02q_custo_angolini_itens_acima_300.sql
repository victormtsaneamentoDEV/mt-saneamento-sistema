-- JÁ APLICADO em 02/12/2026. Não rodar de novo.
-- Victor: "as que foram para Angolini, pega o custo delas" — itens que a folha "sem marca" mandou para ANGOLINI (DN > 300)
-- e estavam com custo da PAM passam ao custo da tabela Angolini mais nova, SEM IPI (regra: Angolini sem IPI).
--   LUVA DE CORRER JM DN 600 → 81.14 LUVA CORRER FD JM DN 600 (R$ 6.872,25; antes PAM R$ 4.433,53)
--   RED. CONCÊNTRICA 350X200 → 109.33 (1.539,76) | 350X250 → 109.311 (1.995,18) | 350X300 → 109.34 (1.652,69)
--   RED. CONCÊNTRICA 450X400 → 109.385 (3.316,01) | REDUÇÃO PONTA BOLSA JGS 400X300 → 105.37 (1.511,43)
-- Ficou de fora: TÊ JGS DN 600 X 200 — a Angolini só tem o TÊ JGSF (com flange) 600×200; continua com o custo PAM.
begin;
create temp table par (descricao text, cod text) on commit drop;
insert into par values ('LUVA DE CORRER JM DN 600','81.14'),
 ('REDUÇÃO FLANGEADA CONCENTRICA PN 10/16 350X200','109.33'),('REDUÇÃO FLANGEADA CONCENTRICA PN 10/16 350X250','109.311'),
 ('REDUÇÃO FLANGEADA CONCENTRICA PN 10/16 350X300','109.34'),('REDUÇÃO FLANGEADA CONCENTRICA PN 10/16 450X400','109.385'),
 ('REDUÇÃO PONTA BOLSA JGS 400X300','105.37');
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, origem_id)
select p.id, null, v.preco_sem_ipi, 'ANGOLINI tabela vigente, cód. ' || v.codigo || ' — ' || v.descricao || ' (sem IPI; Victor, 02/12/2026)',
       'ANG-20261202:' || v.codigo || ':' || p.codigo
from par join public.produtos p on p.descricao = par.descricao and p.excluido_em is null
join public.precos_vigentes v on v.marca = 'ANGOLINI' and v.codigo = par.cod
on conflict (origem_id) do nothing;
update public.produtos p set aliquota_ipi = 0 from par where p.descricao = par.descricao and p.excluido_em is null;
commit;
