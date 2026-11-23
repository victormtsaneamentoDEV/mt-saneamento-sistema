-- JÁ APLICADO em 23/11/2026. Não rodar de novo.
-- Victor: "tubo ponta e bolsa dn 80 esgoto tem só 114" (estava 259 da folha de recontagem) → corrigir saldo.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
select public.corrigir_saldo(p.id, '[{"marca_id":1,"saldo":114}]'::jsonb, 'Victor: tubo esgoto DN 80 tem só 114 barras')
  from public.produtos p where p.codigo = 'E300959-01' and p.excluido_em is null;
select p.descricao, s.saldo from public.produtos p join public.saldos_marca s on s.produto_id = p.id where p.codigo = 'E300959-01';
commit;
