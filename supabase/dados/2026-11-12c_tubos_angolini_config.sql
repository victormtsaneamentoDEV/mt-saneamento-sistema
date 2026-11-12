-- 12/11/2026 (Victor): tubos com flanges ACIMA DE DN 700 são da Angolini, por metro (aba "TUBOS - ANGOLINI Esgoto").
-- custo = R$/m × L + flanges + usinagem × 1,3 (sem IPI); venda × 1,2. A tela "Tubo fabricado" lê estes valores.
begin;
insert into public.configuracoes (chave, valor) values
  ('tubos_angolini', '{
    "800":  {"metro": 6586,  "ffFlanges": 7229.072562503003,  "ffUsinagem": 1376.184016020001,  "pfFlanges": 3614.5362812515014, "pfUsinagem": 688.0920080100005},
    "900":  {"metro": 7575,  "ffFlanges": 18693.94109838641,  "ffUsinagem": 1834.9120213600008, "pfFlanges": 9347.856329693204,  "pfUsinagem": 917.4560106800004},
    "1000": {"metro": 9106,  "ffFlanges": 19249.41263268761,  "ffUsinagem": 2293.6400267000013, "pfFlanges": 9623.820535843804,  "pfUsinagem": 1146.8200133500006},
    "1200": {"metro": 11434, "ffFlanges": 28569.745282060412, "ffUsinagem": 3669.8240427200017, "pfFlanges": 14284.872641030206, "pfUsinagem": 1834.9120213600008}
  }'::jsonb),
  ('multiplicador_tubo_angolini', '1.2'::jsonb)
on conflict (chave) do update set valor = excluded.valor;
select chave, valor from public.configuracoes where chave in ('tubos_angolini', 'multiplicador_tubo_angolini');
commit;
