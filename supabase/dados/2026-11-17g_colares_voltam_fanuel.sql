-- JÁ APLICADO em 17/11/2026 (2 custos). Não rodar de novo.
-- Victor: "deixa o da tabela Fanuel". Desfaz 2026-11-17f (o histórico de custos não pode ser apagado): lança de novo o
-- custo da tabela Fanuel 2026 nos colares DN 300 e DN 250 X 3/4" (R$ 142,28 e R$ 93,31), com a mesma fonte de antes.
begin;
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select p.id, null, v.custo, v.fonte, 'e7c76f8e-9885-429a-bd17-a3761c36b594', 'FANUEL-VOLTA-20261117:' || v.cod || ':' || left(p.id::text, 8)
  from (values ('090595f7', 142.28, 'TABELA FANUEL 2026 — colar p/ FF, FC e DeFoFo, saída 3/4"'),
               ('6bda54c0', 93.31, 'TABELA FANUEL 2026 — colar p/ FF, FC e DeFoFo, saída 3/4"')) v(cod, custo, fonte)
  join public.produtos p on p.codigo = v.cod and p.excluido_em is null
 where not exists (select 1 from public.custos_vigentes c where c.produto_id = p.id and c.marca_id is null and c.custo_com_ipi = v.custo);
select json_agg(x) from (select p.codigo, p.descricao, (select json_agg(json_build_object('c', c.custo_com_ipi, 'f', c.fonte)) from public.custos_vigentes c where c.produto_id = p.id) custo
  from public.produtos p where p.codigo in ('090595f7', '6bda54c0')) x;
commit;
