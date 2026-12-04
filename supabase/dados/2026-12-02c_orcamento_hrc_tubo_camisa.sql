-- JÁ APLICADO em 02/12/2026. Não rodar de novo.
-- Orçamento HRC (id 502, nº 6): "tubo camisa DN 250" = tubo cilíndrico (ponta-ponta) de 6 m — TUBO TCL 250 6000
-- (Victor, 02/12/2026, conversa com o fornecedor: "faz um tubo cilíndrico de 6 metros pra fazer como camisa").
-- Custo de fabricado ponta-ponta sem aba: TK9JGSAZ 250 R$/m × 6 × 1,05 (sem flange, sem adicional).
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, descricao, material, aplicacao, unidade, quantidade,
                                    custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega)
select 502, 38, 'FABRICADO', 'MT', 'TUBO TCL 250 6000', 'FF', 'ÁGUA', 'UN', 1, round(t.preco_com_ipi * 6 * 1.05, 4), 0.0325, 1, 0, '15'
from public.precos_vigentes t where t.marca = 'PAM' and t.modalidade = 'CIF' and t.descricao = 'TUBO TK9JGSAZ 250 6000';
commit;
