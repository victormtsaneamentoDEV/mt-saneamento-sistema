-- JÁ APLICADO em 03/12/2026. Não rodar de novo.
-- Victor mandou os PDFs dos pedidos de compra 034/2026 e 035/2026 feitos à PAM ("coloca esses 2 pedidos no sistema").
-- 034/2026 (02/12, R$ 533.582,29 no PDF): é o rascunho 27 (tubos ponta-bolsa em metro; tinha o nº 033 reservado). Vira
--   A CAMINHO com nº 034. Descontos como no PDF: água 25% (inclusive o DN 150, antes 36,5%), água DN 600 20%, esgoto 30%;
--   custo = tabela PAM CIF × (1 − desconto). Previsão 17/12 (15 dias). O nº 033 ficou sem pedido no sistema.
-- 035/2026 (03/12, R$ 125.907,26): novo, à Saint-Gobain (PAM), 6% sobre a tabela — Ultraquick NG 50/100/150/200,
--   VRPD (retenção dupla) DN 300 e R23FC (com cabeçote) DN 150 ×40 lançado no produto VALVULA R23 GTW DN 150 (o estoque
--   tem a FN; desconto do item ajustado para bater o preço do PDF). Preço de cada item = o do PDF.
begin;
update public.compra_itens i set desconto = case p.codigo_sap when 'E341169-02' then 0.20 when 'E339770-02' then null
   when 'E341281-02' then null when 'E339397-03' then null when 'E341282-02' then null else 0.30 end
from public.produtos p where p.id = i.produto_id and i.compra_id = 27;
update public.compra_itens i set custo_com_ipi = round(v.preco_com_ipi * (1 - coalesce(i.desconto, 0.25)), 4)
from public.produtos p join public.precos_vigentes v on v.codigo = p.codigo_sap and v.marca = 'PAM' and v.modalidade = 'CIF'
where p.id = i.produto_id and i.compra_id = 27;
update public.compras set status = 'PEDIDO', numero_pedido = 34, ano_pedido = 2026, previsao = date '2026-12-17',
  observacoes = coalesce(observacoes || ' | ', '') || 'Pedido 034/2026 enviado à PAM em 02/12/2026 (prazo 15 dias, 30/60/90, CIF).'
where id = 27;
create temp table n35 (ord int, sap text, prod text, q numeric, preco numeric) on commit drop;
insert into n35 values (1,'325024','325024',42,343.68),(2,'325026','325026',32,453.64),(3,'325028','325028',75,659.64),
 (4,'325030','325030',10,689.33),(5,'351618','351618',4,1689.08),(6,'E338350-01','338350',40,845.84);
with c as (insert into public.compras (fornecedor, status, numero_pedido, ano_pedido, desconto, previsao, observacoes, criado_por)
  values ('PAM','PEDIDO',35,2026,0.06,date '2026-12-03','Pedido 035/2026 à Saint-Gobain (PAM) em 03/12/2026, feito fora do sistema; prazo imediato, 30/60/90, CIF. Item 6 = R23FC_GTW_R08.10/16 150 (com cabeçote, E338350-01), lançado no produto VALVULA R23 GTW DN 150.',
   '6dabab07-cf65-4d0a-8c21-423e05429596') returning id)
insert into public.compra_itens (compra_id, ordem, produto_id, marca_id, quantidade, recebido, custo_com_ipi, desconto)
select c.id, n.ord, p.id, 1, n.q, 0, n.preco, case when n.sap = n.prod then null else round(1 - n.preco / v.preco_com_ipi, 8) end
from c, n35 n join public.produtos p on p.codigo = n.prod and p.excluido_em is null
left join public.precos_vigentes v on v.codigo = p.codigo_sap and v.marca = 'PAM' and v.modalidade = 'CIF';
commit;
