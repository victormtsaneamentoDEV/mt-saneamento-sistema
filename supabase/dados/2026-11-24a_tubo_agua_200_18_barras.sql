-- JÁ APLICADO em 24/11/2026. Não rodar de novo.
-- Victor: "tubo de água de 200 coloque apenas 18 barras" → 18 × 6 M = 108 M (estava 168 M = 28 barras).
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
select public.corrigir_saldo(p.id, '[{"marca_id":1,"saldo":108}]'::jsonb, 'Victor: tubo água DN 200 tem 18 barras (18 × 6 M = 108 M)')
  from public.produtos p where p.codigo = 'E341281-02' and p.excluido_em is null;
select p.descricao, s.saldo from public.produtos p join public.saldos_marca s on s.produto_id = p.id where p.codigo = 'E341281-02';
commit;
