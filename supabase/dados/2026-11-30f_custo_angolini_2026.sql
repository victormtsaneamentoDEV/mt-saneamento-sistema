-- JÁ APLICADO em 30/11/2026. Não rodar de novo.
-- Victor mandou a planilha TABELA_ANGOLINI.xls (salva em fev/2025; títulos "MARÇO-2022"/"JANEIRO-23") para conferir
-- os preços do estoque. Conferência: a tabela Angolini 09/2026 do sistema (tabela 12) = planilha × 1,10 em todos os
-- itens comparados (reajuste de 10%), então a planilha é a ANTIGA e os 10 produtos com custo Angolini 2026 estão certos.
-- 4 produtos sem SAP estavam com o custo do AppSheet = planilha antiga c/ IPI; passam ao preço sem IPI da tabela
-- Angolini mais nova (regra do CLAUDE.md): RED. CONC. 150X125 570,12 → 607,39 (109.14); RED. EXC. 100X50 344,71 → 367,25
-- (110.04); RED. EXC. 200X75 802,72 → 855,20 (110.16); RED. PB JGS 80X50 136,17 → 145,07 (105.04).
with novos(produto_id, cod) as (values ('5b454a1c-b612-4509-8b61-cdef242ff537'::uuid,'109.14'),('91aae8bf-94a7-4342-ab5d-2dada231510b'::uuid,'110.16'),
  ('d5d37069-f074-48b2-bbf5-d3e9a1f8d42f'::uuid,'105.04'),('e2412342-b926-4d75-b241-eb78000234fe'::uuid,'110.04'))
insert into custos (produto_id, marca_id, custo_com_ipi, fonte, origem_id)
select n.produto_id, null, round(t.preco_sem_ipi, 4),
       format('ANGOLINI tabela FOB (01/09/2026), sem IPI — %s (cód. %s; antes custo do AppSheet = tabela antiga c/ IPI)', t.descricao, t.codigo),
       format('ANG-2026-09:%s:%s', t.codigo, n.produto_id)
from novos n join tabelas_preco_itens t on t.tabela_id = 12 and t.codigo = n.cod
on conflict (origem_id) do nothing;
