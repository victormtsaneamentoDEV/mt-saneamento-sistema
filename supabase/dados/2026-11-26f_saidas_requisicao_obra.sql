-- JÁ APLICADO em 26/11/2026. Não rodar de novo.
-- Saídas de 26/11/2026 (requisição 300 — hidrante — e lista de separação com "OK"), fotos do Victor.
-- Victor: itens sem saldo (Euro 23 DN 100 e 250, tê FF 100x50) ficam zerados (não lança); kit fixação = parafusos e
-- anéis ABF separados (PN 10: DN 50 4×16/80, DN 100 8×16/80, DN 150 8×20/90, DN 250 12×20/90 + 1 anel ABF por kit;
-- anel ABF DN 100 está zerado → não lança, como em 25/11); VRPU DN 100 = 1; linha cortada da 3ª foto ignorada.
-- Kit fixação DN 150 esgoto (132) ficou de fora até o Victor confirmar a quantidade. Itens sem "OK" não saíram.
begin;
create temp table s (cod text, marca int, qtd numeric) on commit drop;
insert into s values
  ('312866', 1, 7),     -- HIDRANTE DE COLUNA HCS10 DN 100 (requisição 300)
  ('336687', 5, 4),     -- CURVA C45 JGS DN 100
  ('341724', 1, 2),     -- CURVA C45 JGS DN 250
  ('333976', 1, 5),     -- CURVA C90 FF DN 100 (PAM)
  ('336681', 5, 4),     -- CURVA C90 JGS DN 100
  ('E334186-06', 1, 6), -- CURVA C90 JGS DN 250
  ('335956', 5, 2),     -- JDTA DN 100
  ('318716', 5, 2),     -- REDUÇÃO CONCENTRICA 150X100
  ('179f7d1a', 5, 1),   -- REDUÇÃO EXCÊNTRICA 100X50
  ('338377', 1, 4),     -- TAMPÃO KORU PAM ÁGUA
  ('338368', 1, 1),     -- TAMPÃO KORU PAM ESGOTO
  ('300781', 1, 5),     -- TAMPÃO T5 (TD5) DN 100
  ('312197', 1, 1),     -- TÊ FF DN 100 X 100
  ('E305703-07', 5, 2), -- TÊ JGSF DN 250 X 100
  ('341794', 5, 1),     -- TÊ JGSF DN 250 X 250
  ('335500', 5, 2),     -- VALVULA EURO 23 DN 150
  ('335496', 5, 3),     -- VALVULA EURO 23 DN 50
  ('313278', 5, 1),     -- VENTOSA VTF DN 50
  ('325027', 5, 2),     -- ULTRAQUICK TIPO "E" (E.10/16 DN 150)
  ('343881', 5, 1),     -- VALVULA VRPUS DN 100
  ('fc5eb8e7', 5, 72),  -- PARAFUSO 16/80: kits DN 100 (8×8) + DN 50 (2×4)
  ('2544fc23', 5, 28),  -- PARAFUSO 20/90: kits DN 150 água (2×8) + DN 250 (1×12)
  ('6d2f2420', 5, 2),   -- ANEL ABF DN 150 (kits DN 150 água)
  ('b24a64d6', 5, 1),   -- ANEL ABF DN 250
  ('6b964a34', 5, 2);   -- ANEL ABF DN 50
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id)
select p.id, s.marca, 'SAIDA', s.qtd, 'Saída 26/11/2026 (requisição/lista de separação, enviada pelo Victor)', 'e7c76f8e-9885-429a-bd17-a3761c36b594'
  from s join public.produtos p on p.codigo = s.cod and p.excluido_em is null;
commit;
