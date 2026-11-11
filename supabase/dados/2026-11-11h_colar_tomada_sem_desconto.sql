-- Colar de tomada FANUEL sem o desconto de 7% (Victor, 11/11/2026): o desconto é dado na hora, no orçamento.
--   1/2" e 3/4" = coluna CUSTO;  1" = CUSTO × 1,10 (mesma proporção da coluna 1" da planilha).
begin;
with c(dn, custo) as (values
  (50, 23.06), (60, 25.47), (75, 25.59), (80, 25.86), (100, 29.49), (125, 42.34), (150, 47.06), (200, 60.73),
  (250, 73.24), (300, 111.61), (350, 188.06), (400, 193.62), (450, 378.55), (500, 295.75), (600, 431.34)),
s(dn, saida, custo) as (
  select dn, '1/2"', custo from c union all select dn, '3/4"', custo from c union all select dn, '1"', round(custo * 1.10, 2) from c)
insert into public.custos (produto_id, custo_com_ipi, fonte, origem_id)
select p.id, s.custo,
       format('BASE 2026 — aba COLAR TOMADA - FANUEL, saída %s, sem desconto%s', s.saida, case when s.saida = '1"' then ' (custo × 1,10)' else '' end),
       format('BASE2026-FANUEL-CHEIO:DN%s:%s', s.dn, s.saida)
from s join public.produtos p on p.descricao = format('COLAR TOMADA FFD DN %s X %s', s.dn, s.saida);
select json_agg(json_build_object('desc', p.descricao, 'custo', e.valor_unitario) order by p.dn, p.descricao)
from public.produtos p join public.estoque_valorizado e on e.id = p.id where p.descricao like 'COLAR TOMADA FFD DN 100 %' or p.descricao like 'COLAR TOMADA FFD DN 600 %';
commit;
