-- JÁ APLICADO em 02/12/2026. Não rodar de novo.
-- Orçamento HRC (id 502, nº 6), item 31: Victor corrigiu — "800" não era o valor, é o DN do tampão. O item avulso
-- "TAMPA FOFO ARTICULADA DN 700" (custo R$ 800) virou TAMPÃO PAMREX 800 (PAM CIF 316880, articulado; já usado em
-- orçamento anterior), 6 peças, custo da tabela.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
update public.orcamento_itens i set origem = 'TABELA', marca = 'PAM', codigo_fornecedor = v.codigo, descricao = v.descricao,
       custo_com_ipi = v.preco_com_ipi, aliquota_ipi = v.ipi
from public.precos_vigentes v
where i.orcamento_id = 502 and i.ordem = 31 and v.marca = 'PAM' and v.modalidade = 'CIF' and v.codigo = '316880';
commit;
