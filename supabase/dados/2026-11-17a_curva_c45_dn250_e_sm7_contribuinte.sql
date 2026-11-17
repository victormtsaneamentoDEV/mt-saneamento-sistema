-- JÁ APLICADO em 17/11/2026.
-- Respostas do Victor (17/11/2026):
-- 3) Curva C45 FF DN 250: a peça a mais da contagem do Leandro (planilha 13 × sistema 12) é PAM → +1 na marca PAM.
-- 5) SM7 ENGENHARIA (Tanks BR) é contribuinte de ICMS → orçamentos Nº3 e Nº4 (rascunho) sem ICMS no preço.
begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}', true);
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo)
select p.id, m.id, 'AJUSTE_ENTRADA', 1, 'Planilha do estoque: contagem do Leandro (13/11/2026) — peça a mais é PAM (Victor, 17/11/2026)'
  from public.produtos p, public.marcas m
 where p.descricao = 'CURVA C45 FF- DN 250' and p.ativo and p.excluido_em is null and m.nome = 'PAM';
update public.orcamentos set cliente_contribuinte = true
 where id in (265, 340) and cliente_nome = 'SM7 ENGENHARIA, TECNOLOGIA E IMPORTACAO LTDA' and status = 'RASCUNHO' and atual;
create temp table r as
select (select json_agg(json_build_object(m.nome, s.saldo)) from public.saldos_marca s join public.marcas m on m.id = s.marca_id
         join public.produtos p on p.id = s.produto_id where p.descricao = 'CURVA C45 FF- DN 250' and p.ativo and s.saldo <> 0) curva,
       (select json_agg(json_build_object('n', o.numero, 'contrib', o.cliente_contribuinte, 'total',
               (select sum(preco_com_ipi * quantidade) from public.orcamento_itens where orcamento_id = o.id)) order by o.numero)
          from public.orcamentos o where o.id in (265, 340)) orcs;
reset role;
select * from r;
commit;
