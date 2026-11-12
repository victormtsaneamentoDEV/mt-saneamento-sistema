-- Parafusos: preço de venda = custo × 1,6, arredondado para cima (Victor, 12/11/2026). Substitui o × 2 de 11/11/2026.
-- O parafuso da MT é um conjunto (parafuso + 1 porca + 2 arruelas), custo MSM. Os anéis continuam × 2.
begin;
update public.produtos p
set multiplicador = 1.6
from public.categorias k
where k.id = p.categoria_id and (k.nome like 'PARAFUSO%' or k.nome like 'PARFUSO%')
returning p.codigo, p.descricao, p.multiplicador;
commit;
