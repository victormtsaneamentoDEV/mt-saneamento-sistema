-- JÁ APLICADO em 02/12/2026. Não rodar de novo.
-- Complementos do orçamento HRC (id 502, nº 6), respostas do Victor:
--  "2 - 800": TAMPA FOFO ARTICULADA DN 700 × 6, item avulso com custo R$ 800,00 (sem IPI, como as tampas).
--  "5 - 150mm para 50mm": tê de redução com flange = TÊ FF DN 150 X 50 (estoque), 1 peça (quantidade não informada).
--  "6 - sim": tocos FF DN 150 maiores que 6 m divididos em tubos de até 6 m:
--     7,70 = 6,00 + 1,70 | 13,00 (×2) = 6,00 + 6,00 + 1,00 cada | 16,40 = 6,00 + 6,00 + 4,40 | 31,50 = 5 × 6,00 + 1,50
--     → TFL 150 6000 × 12, 1700 × 1, 1000 × 2, 4400 × 1, 1500 × 1.
-- "1" (curvas e tubo PVC DeFoFo): valor ainda não informado — fica para o Victor lançar à mão.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
create temp table fab on commit drop as
select d.mm, d.qtd, round(((t.preco_com_ipi * d.mm / 1000.0) + (f.preco_com_ipi + round(3.14 * 150 * 0.285, 4)) * 2) * 1.05, 4) custo
from (values (6000, 12), (1700, 1), (1000, 2), (4400, 1), (1500, 1)) d(mm, qtd)
join public.precos_vigentes t on t.marca = 'PAM' and t.modalidade = 'CIF' and t.descricao = 'TUBO TK9JGSAZ 150 6000'
join public.precos_vigentes f on f.marca = 'PAM' and f.modalidade = 'CIF' and f.descricao = 'FLANGE-AVULSO FA.10/16_SP 150';

insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega)
values (502, 31, 'AVULSO', null, null, null, 'TAMPA FOFO ARTICULADA DN 700', 'FFD', 'ÁGUA', 'UN', 6, 800, 0, 1, 0, '15');

insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega)
select 502, 32, 'ESTOQUE', null, p.codigo, p.id, e.descricao, 'FFD', 'ÁGUA', 'UN', 1, e.valor_unitario, coalesce(p.aliquota_ipi, 0.0325), 1, 0,
       case when e.saldo >= 1 then 'IMEDIATO' else '15' end
from public.produtos p join public.estoque_valorizado e on e.id = p.id where p.codigo = '342015';

insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega)
select 502, 32 + row_number() over (order by mm desc), 'FABRICADO', 'MT', null, null, 'TUBO TFL.10/16 150 ' || mm, 'FF', 'ÁGUA', 'UN',
       qtd, custo, 0.0325, 1, 0, '15'
from fab;
commit;
