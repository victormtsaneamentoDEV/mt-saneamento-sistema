-- 12/11/2026 (Victor): custo dos colares de tomada pela TABELA FANUEL 2026 (PDF), "Colares de Tomada para tubos FF, FC e DeFoFo".
--   1/2" e 3/4" = preço da tabela; 1" = preço × 1,10 (a tabela 2026 diz "consultar"; mesma regra de 11/11/2026).
--   Fanuel é sem impostos: custo = preço da tabela e alíquota de IPI 0 (igual Gibault/JDTA da Fanuel).
-- Também desativa 5 cadastros vazios "VALVULA VRPUS DN" (sem DN, sem custo e sem saldo; sobra da importação do AppSheet).
begin;
with c(dn, custo) as (values
  (50, 29.33), (60, 32.47), (75, 32.62), (80, 31.84), (100, 37.61), (125, 52.15), (150, 57.97), (200, 74.84),
  (250, 93.31), (300, 142.28), (350, 239.67), (400, 238.48), (450, 466.26), (500, 364.28), (600, 549.44)),
s(dn, saida, custo) as (
  select dn, '1/2"', custo from c union all select dn, '3/4"', custo from c union all select dn, '1"', round(custo * 1.10, 2) from c),
novos as (
  insert into public.custos (produto_id, custo_com_ipi, fonte, origem_id)
  select p.id, s.custo,
         format('TABELA FANUEL 2026 — colar p/ FF, FC e DeFoFo, saída %s%s', s.saida, case when s.saida = '1"' then ' (preço × 1,10)' else '' end),
         format('FANUEL2026:COLAR:DN%s:%s', s.dn, s.saida)
  from s join public.produtos p on p.ativo and p.descricao = format('COLAR TOMADA FFD DN %s X %s', s.dn, s.saida)
  returning produto_id, custo_com_ipi)
select (select count(*) from novos) custos_novos;
update public.produtos set aliquota_ipi = 0 where ativo and descricao like 'COLAR TOMADA FFD DN %';
update public.produtos set ativo = false
where descricao = 'VALVULA VRPUS DN' and ativo
  and not exists (select 1 from public.movimentos m where m.produto_id = produtos.id);
select descricao, valor_unitario from public.estoque_valorizado where descricao in ('COLAR TOMADA FFD DN 100 X 1/2"', 'COLAR TOMADA FFD DN 300 X 1"', 'COLAR TOMADA FFD DN 600 X 3/4"')
union all select 'VRPUS DN vazias ainda ativas', count(*) from public.produtos where descricao = 'VALVULA VRPUS DN' and ativo;
commit;
