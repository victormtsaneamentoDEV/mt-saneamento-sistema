-- Parafusos: preço de venda = custo × 2, arredondado para cima (Victor, 11/11/2026), igual aos anéis.
-- Custos continuam os que já estão no sistema.
begin;
update public.produtos p
set multiplicador = 2
from public.categorias k
where k.id = p.categoria_id and (k.nome like 'PARAFUSO%' or k.nome like 'PARFUSO%');
commit;
