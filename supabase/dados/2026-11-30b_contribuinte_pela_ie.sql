-- JÁ APLICADO em 30/11/2026. Não rodar de novo.
-- Victor ("pode fazer o que achar melhor"): cliente com Inscrição Estadual preenchida (com número) = contribuinte de
-- ICMS. Os sem IE ficam "não informado". Só cadastro de clientes; orçamentos já feitos não mudam.
update public.clientes set contribuinte_icms = true
 where excluido_em is null and contribuinte_icms is null and coalesce(btrim(ie), '') <> '' and ie !~* 'ISENT' and ie ~ '\d{5,}';
