-- JÁ APLICADO em 09/12/2026. Não rodar de novo.
-- NF de compra (Victor, 09/12/2026): 2.000 PC "PARAFUSO SX 5.8 M20X90MM RT C/ 1 PORCA C/ 2 ARRUELA LISA GALV. A FOGO",
-- R$ 9,10/un, sem IPI (fornecedor do Simples). = PARAFUSO SEXTAVADO AÇO GALVANIZADO A FOGO 20/90, marca FP PARAFUSOS
-- (escolha do Victor; saldo 2.794 → 4.794). Custo R$ 13,00 (BASE 2026) → R$ 9,10 (Victor: "Sim"); IPI da compra 0.
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, documento)
values ('c01af7fb-7a05-4114-a0ae-0461fc437e3e', (select id from public.marcas where nome = 'FP PARAFUSOS'), 'ENTRADA', 2000,
        'Compra: NF do fornecedor, parafuso SX 5.8 M20x90 c/ 1 porca e 2 arruelas galv. a fogo, R$ 9,10/un (Victor, 09/12/2026)', 'NF compra');
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte)
values ('c01af7fb-7a05-4114-a0ae-0461fc437e3e', null, 9.10, 'NF de compra: R$ 9,10/un sem IPI (Victor, 09/12/2026)');
update public.produtos set aliquota_ipi = 0 where id = 'c01af7fb-7a05-4114-a0ae-0461fc437e3e';
