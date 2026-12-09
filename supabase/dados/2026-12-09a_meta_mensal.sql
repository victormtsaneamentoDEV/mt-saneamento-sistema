-- JÁ APLICADO em 09/12/2026. Não rodar de novo.
-- Meta do mês (Victor, 09/12/2026: "meta de faturamento mensal de 2 milhões… lucro líquido de 20% já abatendo todos os
-- impostos, frete, despesas e comissão"; "essa meta é para o ano que vem"). Só Admin/Gerente veem (Início e orçamento).
-- Faturamento conta na aprovação. Antes de 2027-01 o Início mostra como prévia. Editável em Mais → Impostos e custos.
insert into public.configuracoes (chave, valor, descricao)
values ('meta_mensal', '{"ativa": true, "faturamento": 2000000, "lucro": 0.2, "inicio": "2027-01"}'::jsonb,
        'Meta do mês: faturamento (aprovação), lucro líquido sobre a nota e mês de início')
on conflict (chave) do nothing;
