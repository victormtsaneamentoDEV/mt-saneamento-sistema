-- JÁ APLICADO em 11/12/2026.
-- Victor: joelho 87°30' J87SBB (linha predial, Tampelli) DN 50/75/100/150 — 6, 9, 7 e 10 peças; cada joelho
-- acompanha 2 anéis AFLEX (o HL é para tubo de PVC, não é o nosso). Marca TAMPELLI (nova). Sem custo (fica em "Sem valor").
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
insert into public.marcas (nome) select 'TAMPELLI' where not exists (select 1 from public.marcas where upper(nome)='TAMPELLI');
insert into public.categorias (nome) select n from (values ('JOELHO PREDIAL'),('ANEL AFLEX')) v(n)
 where not exists (select 1 from public.categorias c where upper(c.nome)=v.n);
with v(cod, descr, cat, dn, ipi) as (values
  ('J87SBB-050','JOELHO 87°30'' J87SBB DN 50','JOELHO PREDIAL',50,0.0325),('J87SBB-075','JOELHO 87°30'' J87SBB DN 75','JOELHO PREDIAL',75,0.0325),
  ('J87SBB-100','JOELHO 87°30'' J87SBB DN 100','JOELHO PREDIAL',100,0.0325),('J87SBB-150','JOELHO 87°30'' J87SBB DN 150','JOELHO PREDIAL',150,0.0325),
  ('AFLEX-050','ANEL AFLEX DN 50','ANEL AFLEX',50,0),('AFLEX-075','ANEL AFLEX DN 75','ANEL AFLEX',75,0),
  ('AFLEX-100','ANEL AFLEX DN 100','ANEL AFLEX',100,0),('AFLEX-150','ANEL AFLEX DN 150','ANEL AFLEX',150,0))
insert into public.produtos (codigo, descricao, unidade, categoria_id, medida, dn, aliquota_ipi, estoque_minimo)
select v.cod, v.descr, 'UN', c.id, 'DN '||v.dn, v.dn, v.ipi, 20 from v join public.categorias c on upper(c.nome)=v.cat
 where not exists (select 1 from public.produtos p where p.codigo=v.cod and p.excluido_em is null);
with q(cod, qtd) as (values ('J87SBB-050',6),('J87SBB-075',9),('J87SBB-100',7),('J87SBB-150',10),
  ('AFLEX-050',12),('AFLEX-075',18),('AFLEX-100',14),('AFLEX-150',20))
select q.cod, public.corrigir_saldo(p.id, jsonb_build_array(jsonb_build_object('marca_id', m.id, 'saldo', q.qtd)),
  'entrada dos joelhos J87SBB Tampelli (2 anéis por joelho), Victor 11/12/2026')
  from q join public.produtos p on p.codigo=q.cod and p.excluido_em is null join public.marcas m on m.nome='TAMPELLI';
commit;
