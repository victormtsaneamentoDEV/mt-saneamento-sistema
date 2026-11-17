-- JÁ APLICADO em 17/11/2026 (2 custos). Não rodar de novo.
-- Custo de 2 colares de tomada pela nota de compra que o Victor mandou (fornecedor do RJ, sem IPI):
--   COLAR DE TOMADA FF DN 300 MM X 3/4 — 30 peças a R$ 66,16 (antes R$ 142,28, tabela Fanuel 2026)
--   COLAR DE TOMADA FF DN 250 MM X 3/4 — 40 peças a R$ 43,39 (antes R$ 93,31, tabela Fanuel 2026)
-- Os custos anteriores ficam no histórico.
begin;
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select p.id, null, v.custo, v.fonte, 'e7c76f8e-9885-429a-bd17-a3761c36b594', 'NF-COLAR-20261117:' || v.cod || ':' || left(p.id::text, 8)
  from (values ('090595f7', 66.16, 'NF de compra (30 peças a R$ 66,16, sem IPI), 17/11/2026'),
               ('6bda54c0', 43.39, 'NF de compra (40 peças a R$ 43,39, sem IPI), 17/11/2026')) v(cod, custo, fonte)
  join public.produtos p on p.codigo = v.cod and p.excluido_em is null
 where not exists (select 1 from public.custos_vigentes c where c.produto_id = p.id and c.marca_id is null and c.custo_com_ipi = v.custo);
select json_agg(x) from (select p.codigo, p.descricao, (select json_agg(c.custo_com_ipi) from public.custos_vigentes c where c.produto_id = p.id) custo
  from public.produtos p where p.codigo in ('090595f7', '6bda54c0')) x;
commit;
