-- JÁ APLICADO em 01/12/2026. Não rodar de novo.
-- Victor (contagem pelo WhatsApp, 01/12/2026): "Válvula retenção dupla 300 — só tem 1"; "Jdta 50 20 peças"; "deixe
-- assim no estoque". Corrigido por public.corrigir_saldo (como o Admin), marca SEM MARCA (id 5), únicas com saldo:
--   JDTA DN 50 (350856)          40 → 20  (AJUSTE_SAIDA 20)
--   VBW.DP DN 300 (351618)        4 →  1  (AJUSTE_SAIDA 3)  — válvula de retenção dupla portinhola
-- Ficou de fora: "uma luva de 600 / Ultralink" (não há luva Ultralink DN 600 no cadastro; perguntar ao Victor) e
-- "contar as juntas Gibault" (é pedido de contagem, não saldo).
begin;
select set_config('request.jwt.claims', '{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}', true);
set local role authenticated;
select public.corrigir_saldo('bc941958-b008-46d7-832a-ae574887951d', '[{"marca_id":5,"saldo":20}]',
         'Contagem: JDTA DN 50 = 20 peças (Victor, 01/12/2026)'),
       public.corrigir_saldo('c54a2451-cd59-4b41-9635-760aeb624464', '[{"marca_id":5,"saldo":1}]',
         'Contagem: válvula retenção dupla DN 300 = 1 peça (Victor, 01/12/2026)');
commit;
