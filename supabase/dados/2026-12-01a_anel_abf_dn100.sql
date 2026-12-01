-- JÁ APLICADO em 01/12/2026. Não rodar de novo.
-- Victor: "coloque 161 anel ABF DN 100 no sistema, acho que ele estava oculto, fizemos a contagem, tem 161".
-- 1) ANEL ABF DN 100 (codigo dea87872; saldo 0 e sem lançamento → estava oculto): saldo SEM MARCA = 161 por
--    public.corrigir_saldo (como o Admin), motivo "Contagem: 161 peças (Victor, 01/12/2026)" → AJUSTE_ENTRADA 161.
--    O "ANEL ABF C/ ALMA METALICA DN 100" (PAM 328895, 10 peças) não foi mexido.
-- 2) Custo: R$ 3,00 (AppSheet) → R$ 5,7112 (planilha Angolini, aba acessórios, cód. 302.05 ABF PN 10 DN 100;
--    a tabela Angolini 09/2026 do sistema não tem anéis). Victor: "pode trocar o custo do anel".
insert into custos (produto_id, marca_id, custo_com_ipi, fonte, origem_id)
values ('ebc240b8-959c-4a23-b600-1894b0cbee56', null, 5.7112,
        'ANGOLINI planilha acessórios, cód. 302.05 — ABF (PN 10) PB 15 DN 100 (Victor, 01/12/2026; antes R$ 3,00 do AppSheet)',
        'ANG-ACESS:302.05:ebc240b8')
on conflict (origem_id) do nothing;

-- 3) Victor, 01/12/2026, depois: "volta o valor do anel ABF de 100 para 3 reais" → custo R$ 3,00 de novo (JÁ APLICADO).
insert into custos (produto_id, marca_id, custo_com_ipi, fonte, origem_id)
values ('ebc240b8-959c-4a23-b600-1894b0cbee56', null, 3.0000, 'Valor definido pelo Victor (01/12/2026): volta a R$ 3,00',
        'MANUAL-20261201:anel-abf-100:ebc240b8')
on conflict (origem_id) do nothing;
