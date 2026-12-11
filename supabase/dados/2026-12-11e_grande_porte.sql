-- JÁ APLICADO em 11/12/2026. Victor: "a gente é uma empresa de grande porte… retira da lista os que a gente não pode
-- participar" e "remove esses 2 orçamentos": apagados os orçamentos de estudo id 555 e 556 (apagar_orcamento) e
-- descartadas as licitações abertas só para ME/EPP (conferido item a item no PNCP, campo tipoBeneficio):
-- 60 Aeronáutica (6/6 exclusivos), 52 CESAMA (43/43), 53 SAAE (39 exclusivos; os 3 de ampla são PVC DeFoFo).
select public.apagar_orcamento(555), public.apagar_orcamento(556);  -- como Victor (jwt), ver 2026-12-11d
update public.licitacoes set status = 'DESCARTADA', status_em = now() where id in (60, 52, 53);

-- Victor (11/12/2026): "pode descartar" — Sapucaia (ferragens, nada nosso).
update public.licitacoes set status = 'DESCARTADA', status_em = now() where id = 58;
