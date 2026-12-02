-- JÁ APLICADO em 02/12/2026. Não rodar de novo.
-- Orçamento HRC (502): itens de ESTOQUE com par pintado na PAM (pam_pintadas, migração 78) passam ao custo da peça
-- pintada. Só o it.8 tinha: EXTREMIDADE FLANGE BOLSA DN 150 — CEFJGS_NG.10/16_SP R$ 277,00 → EFJGS_NG.10/16 R$ 303,02
-- (preço 430 → 470). Total R$ 299.433 → R$ 299.593. Flange avulso DN 80 (it.26) não tem versão pintada.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
select set_config('mt.aplicar_margem', '1', true);
update public.orcamento_itens i set custo_com_ipi = p.preco_com_ipi, aliquota_ipi = coalesce(p.ipi, 0.0325)
from public.orcamento_itens x cross join lateral public.pam_pintadas(array[x.codigo_fornecedor], 'CIF') p
where x.id = i.id and i.orcamento_id = 502 and i.origem = 'ESTOQUE';
select set_config('mt.aplicar_margem', '', true);
commit;
