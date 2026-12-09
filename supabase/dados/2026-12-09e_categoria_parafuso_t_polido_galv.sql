-- JÁ APLICADO em 09/12/2026. Não rodar de novo.
-- Victor: categoria "PARAFUSO T POLIDO" passa a "PARAFUSO T POLIDO/GALV" (tem os T polidos e o T galvanizado a fogo
-- 18-88, renomeado por ele na tela). Os 6 itens continuam na mesma categoria.
update public.categorias set nome = 'PARAFUSO T POLIDO/GALV' where id = 22 and nome = 'PARAFUSO T POLIDO';

-- Logo depois o Victor mudou de ideia: "coloca só PARAFUSO T".
update public.categorias set nome = 'PARAFUSO T' where id = 22;
