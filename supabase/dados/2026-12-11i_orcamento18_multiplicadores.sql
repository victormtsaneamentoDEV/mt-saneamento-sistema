-- JÁ APLICADO em 11/12/2026 (Victor: "1,67 nos tubos e nas conexões 1,72").
-- Orçamento nº 18 (id 564, Carisma): tocos 1,67 e demais itens 1,72 sobre o custo sem IPI.
update orcamento_itens
   set multiplicador = round((case when descricao ilike 'TOCO%' then 1.67 else 1.72 end)
                             * (1 - encargos) / (1 + coalesce(aliquota_ipi, 0)), 10)
 where orcamento_id = 564;

-- JÁ APLICADO em 11/12/2026 (Victor: "os que estavam em 1,72 coloca tudo 1,75"). Tocos seguem 1,67.
update orcamento_itens
   set multiplicador = round(1.75 * (1 - encargos) / (1 + coalesce(aliquota_ipi, 0)), 10)
 where orcamento_id = 564 and descricao not ilike 'TOCO%';

-- JÁ APLICADO em 11/12/2026 (Victor): parafuso 20/90 = R$ 11,70 + IPI 6,5%; 16/80 = R$ 7,00 + 6,5%; multiplicador 1,75.
update orcamento_itens set custo_com_ipi = 12.4605, aliquota_ipi = 0.065 where id = 3562;
update orcamento_itens set custo_com_ipi = 7.4550,  aliquota_ipi = 0.065 where id = 3564;
update orcamento_itens set multiplicador = round(1.75 * (1 - encargos) / (1 + aliquota_ipi), 10) where id in (3562, 3564);

-- JÁ APLICADO em 11/12/2026 (Victor: "11,70 + 6,5% × 1,75 = 21,81"): multiplicador sobre o custo COM IPI.
update orcamento_itens
   set multiplicador = round((case when descricao ilike 'TOCO%' then 1.67 else 1.75 end) * (1 - encargos), 10)
 where orcamento_id = 564;
