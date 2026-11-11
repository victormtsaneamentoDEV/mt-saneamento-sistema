-- 11/11/2026 — alíquota de IPI de cada produto do estoque (pedido do Victor; texto da proposta:
-- "IPI Conexões e Tubos 3,25% - Parafusos 6,5%"; válvulas 0% e anéis de borracha 5,2% como na tabela PAM).
-- O custo e o preço de venda (com IPI) NÃO mudam: muda só a divisão "sem IPI + IPI" na proposta.
begin;
-- Padrões por nome de categoria (LIKE), para não errar por nome comprido/abreviado.
with regra(padrao, ipi) as (values
  ('PARAFUSO%', 0.065), ('PARFUSO%', 0.065),
  ('VALVULA%', 0), ('VBW%', 0), ('VENTOSA%', 0), ('VTF%', 0), ('FLAP%', 0), ('FILTRO%', 0), ('VOLANTE%', 0),
  ('HIDROMETRO%', 0), ('MEDIDOR%', 0),
  ('ANEL%', 0.052))
update public.produtos p
set aliquota_ipi = coalesce((select r.ipi from regra r join public.categorias k on k.nome like r.padrao where k.id = p.categoria_id limit 1), 0.0325);

select json_agg(x order by x.ipi desc, x.categoria) from (
  select k.nome categoria, p.aliquota_ipi ipi, count(*) produtos
  from public.produtos p left join public.categorias k on k.id = p.categoria_id group by 1, 2) x;
commit;
