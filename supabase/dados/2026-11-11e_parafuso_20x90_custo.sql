-- Parafuso sextavado galv. a fogo 20/90: custo do AppSheet (R$ 23,67) estava errado.
-- Victor (11/11/2026): custo certo ≈ R$ 12,67 → gravado R$ 12,66, que × 1,5 dá R$ 19,00 como na proposta URBAN
-- (12,67 × 1,5 = 19,005 subiria para R$ 20). O custo antigo fica no histórico.
insert into public.custos (produto_id, custo_com_ipi, fonte)
select id, 12.66, 'Correção 11/11/2026 (Victor): proposta URBAN 09/11/2026 — R$ 19,00 com × 1,5'
from public.produtos where codigo = '2544fc23';
