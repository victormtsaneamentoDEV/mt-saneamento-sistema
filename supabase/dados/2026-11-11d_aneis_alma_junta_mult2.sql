-- Anéis ABF c/ alma metálica e anéis de junta mecânica: preço de venda = custo × 2, arredondado para cima
-- (pedido do Victor em 11/11/2026; o ANEL ABF já estava em ×2).
begin;
update public.produtos p
set multiplicador = 2
from public.categorias k
where k.id = p.categoria_id
  and (k.nome like 'ANEL ABF C/ ALMA%' or k.nome like 'ANEL DE JUNTA MECANICA%');
commit;
