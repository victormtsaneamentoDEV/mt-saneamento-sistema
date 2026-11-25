-- JÁ APLICADO em 25/11/2026. Não rodar de novo.
-- Saídas de 25/11/2026 (papel "Saída" do estoque, foto do Victor). Victor confirmou: válvula Euro 23 DN 100 "deixa
-- vazio" (sai o que tem, 3); anel ABF DN 200 = o "ANEL ABF DN 200"; curvas JGS 150 saem da PAM. Ficaram de fora
-- (Victor): anel ABF DN 100 e luva JM DN 600 (zerados), parafuso T 18/114, "curva dissimétrica" e "tampinha quadrada".
begin;
create temp table s (cod text, marca int, qtd numeric) on commit drop;
insert into s values
  ('2c9d9342', 5, 20),   -- HIDROMETRO UNI JATO 3/4" 3M³
  ('2544fc23', 5, 104),  -- PARAFUSO SEXTAVADO 20/90
  ('336682', 1, 4),      -- CURVA C90 JGS DN 150 (PAM)
  ('336685', 1, 2),      -- CURVA C45 JGS DN 150 (PAM)
  ('300628', 5, 6),      -- ANEL JGS DN 150
  ('fc5eb8e7', 5, 167),  -- PARAFUSO SEXTAVADO 16/80
  ('d4072f33', 5, 2),    -- ANEL DE JUNTA MECANICA DN 600
  ('335499', 5, 3),      -- VALVULA EURO 23 DN 100 (zera)
  ('3fcc109d', 5, 13);   -- ANEL ABF DN 200
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id)
select p.id, s.marca, 'SAIDA', s.qtd, 'Saída 25/11/2026 (papel do estoque, enviado pelo Victor)', 'e7c76f8e-9885-429a-bd17-a3761c36b594'
  from s join public.produtos p on p.codigo = s.cod and p.excluido_em is null;
commit;
