-- JÁ APLICADO em 15/12/2026 (Victor: "da baixa nos joelho se tiver no estoque"). Req 321 Plaenge: 4 joelhos J87SBB DN 100 (TAMPELLI).
insert into movimentos(produto_id,marca_id,tipo,quantidade,motivo,documento,usuario_id) values ('7ce97a1d-5db7-4006-96f8-f53d329a6856',(select id from marcas where nome='TAMPELLI'),'SAIDA',4,'Requerimento 321 (Plaenge Residencial): JOELHO 87º30'' HL DN 100','REQ 321','e7c76f8e-9885-429a-bd17-a3761c36b594');
-- Victor: "da baixa nos aneis tbm" — 8 AFLEX DN 100 (2 por joelho).
insert into movimentos(produto_id,marca_id,tipo,quantidade,motivo,documento,usuario_id) values ('558d8875-0634-40e6-b8b2-1a54923f322a',(select id from marcas where nome='TAMPELLI'),'SAIDA',8,'Requerimento 321 (Plaenge Residencial): anéis AFLEX dos 4 joelhos DN 100 (2 cada)','REQ 321','e7c76f8e-9885-429a-bd17-a3761c36b594');
-- ESTORNADO no mesmo dia (Victor: "n da baixa… isso ja tinha saido… a gente ja fez a contagem com eles de fora").
insert into movimentos(produto_id,marca_id,tipo,quantidade,motivo,documento,usuario_id)
select produto_id,marca_id,'ENTRADA',quantidade,'Estorno: baixa do requerimento 321 lançada por engano (já tinha saído; contagem feita sem esses itens)','REQ 321','e7c76f8e-9885-429a-bd17-a3761c36b594'
from movimentos where documento='REQ 321' and tipo='SAIDA';
