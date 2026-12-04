-- JÁ APLICADO em 02/12/2026. Não rodar de novo.
-- Victor: "sim, passe todos" — itens de ESTOQUE dos orçamentos abertos (versão atual, RASCUNHO/ENVIADO) que são peça SP
-- com par pintado na PAM (pam_pintadas, migração 78, na modalidade do orçamento) passam ao custo da peça pintada.
-- 37 itens em 7 orçamentos. O multiplicador de cada item ficou igual (mantém o % que o item já tinha, inclusive os
-- ajustados à mão); só o custo muda. Totais: 459 22.261 → 23.064 | 476 45.968 → 46.653 | 478 443.117 → 446.443 |
-- 480 477.520 → 481.196 | 484 97.204 → 99.780 | 489 897 → 915 | 516 30.702 → 30.817.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
create temp table base on commit drop as
select i.id, i.codigo_fornecedor cod, coalesce(o.modalidade_custo::text,'CIF') modal, i.custo_com_ipi c0
from public.orcamento_itens i join public.orcamentos o on o.id = i.orcamento_id
where o.atual and o.status in ('RASCUNHO','ENVIADO') and i.origem = 'ESTOQUE';
create temp table par on commit drop as
select 'CIF'::text modal, * from public.pam_pintadas((select array_agg(distinct cod) from base where modal = 'CIF'), 'CIF')
union all select 'FOB', * from public.pam_pintadas((select array_agg(distinct cod) from base where modal = 'FOB'), 'FOB');
update public.orcamento_itens i set custo_com_ipi = p.preco_com_ipi, aliquota_ipi = coalesce(p.ipi, 0.0325)
from base b join par p on p.codigo_sp = b.cod and p.modal = b.modal
where b.id = i.id and p.preco_com_ipi <> b.c0;
commit;
