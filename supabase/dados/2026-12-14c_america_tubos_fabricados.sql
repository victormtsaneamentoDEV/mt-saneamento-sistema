-- JÁ APLICADO em 14/12/2026. Orçamento nº 19 (América, id 572), pedido do Marco/Victor:
-- itens 19 e 24 (tubo flangeado DN 80) estavam com o tubo pronto da tabela PAM; passam à conta de fabricação
-- (tubo TK9JGSAZ 80 R$ 286,1161/m + flange FA.10/16/25/40_SP 80 R$ 90,8807 + solda 71,592) × 1,05, margem 1,60.
-- Item 31 (tampão DN 900): venda R$ 3.000.
update orcamento_itens set descricao='TUBO TFL.10/16 80 1000', custo_com_ipi=641.6146 where orcamento_id=572 and ordem=19;
update orcamento_itens set descricao='TUBO TFP.10/16 80 1500', custo_com_ipi=673.7292 where orcamento_id=572 and ordem=24;
update orcamento_itens set multiplicador=round(1.60*(1-encargos),8) where orcamento_id=572 and ordem in (19,24);
update orcamento_itens set multiplicador=round(3000*(1-encargos)/1300,8) where orcamento_id=572 and ordem=31;
