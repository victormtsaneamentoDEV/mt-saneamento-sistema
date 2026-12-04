-- JÁ APLICADO em 04/12/2026 (Victor: "retire essa categoria pois tá errada").
-- Categoria 23 "PARFUSO SEXTAVADO AÇO GALVANIZADO A FOGO" (erro de digitação, duplicava a 21 "PARAFUSO ...").
-- Tinha só 1 produto, inativo (cadastro duplicado do 16/80): passa para a categoria 21 e a 23 é apagada.
begin;
update produtos set categoria_id = 21 where id = '194ae72b-6efb-44c4-a5e1-ff19857bd724' and categoria_id = 23;
delete from categorias where id = 23;
commit;
