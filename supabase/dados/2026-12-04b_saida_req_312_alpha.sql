-- JÁ APLICADO em 04/12/2026: saída do Requerimento 312 (Alpha Engenharia), itens marcados de azul na folha (Victor).
-- Depois (Victor): itens 6 e 11 "Euro 23 F/V" = VALVULA R23 GTW DN 200 (4) e DN 150 (2); item 8 REFF10 = redução excêntrica 200x150 (2).
begin;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
set local role authenticated;
select count(*) from public.lancar_movimentos((select jsonb_agg(jsonb_build_object('produto_id',p.id,'marca_id',(select id from marcas where nome = case when p.descricao like 'ANEL ABF DN%' then 'CBI' else 'PAM' end),'quantidade',v.q))
from (values ('306408',2),('334192',3),('325750',2),('318716',2),('335957',2),('327102',2),('333901',3),('318674',2),('341871',1),('342017',2),('344277',2),('dea87872',2),('6d2f2420',25),('3fcc109d',20)) v(c,q)
join produtos p on p.codigo=v.c and p.ativo),'SAIDA','Saída Req. 312 - Alpha Engenharia','REQ 312',null);
commit;

begin;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
set local role authenticated;
select count(*) from public.lancar_movimentos((select jsonb_agg(jsonb_build_object('produto_id',p.id,'marca_id',(select id from marcas where nome='PAM'),'quantidade',v.q))
from (values ('338351',4),('338350',2),('311414',2)) v(c,q) join produtos p on p.codigo=v.c and p.ativo),'SAIDA','Saída Req. 312 - Alpha Engenharia','REQ 312',null);
commit;
