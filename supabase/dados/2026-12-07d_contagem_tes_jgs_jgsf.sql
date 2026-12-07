-- JÁ APLICADO em 07/12/2026.
-- Contagem dos tês do Victor (07/12/2026): "TE BB" = TÊ JGS, "TE BF" = TÊ JGSF (nomes do sistema já no padrão PAM).
-- Saldo certo por marca via public.corrigir_saldo (lança a diferença como AJUSTE com motivo). NÃO muda custo
-- (Victor: "só altera as marcas dos itens, não mude o valor de custo"). Confirmado com o Victor: "80 100" = TÊ JGS 100 X 80;
-- JGSF 250 X 100 = 2 PAM; JGSF 300 X 150 e 600 X 200 (fora da lista) ficam como estão.
-- Marcas novas: MTSAN, ML, CMC, ALDEBARÃ, SANCOFERR. Produtos novos (não existiam): TÊ JGSF DN 50 X 50, 350 X 100 e
-- 400 X 100, custo Angolini sem IPI (127.01, 127.27, 127.31), como o TÊ JGSF DN 600 X 200.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);

insert into public.marcas (nome)
select n from (values ('MTSAN'), ('ML'), ('CMC'), ('ALDEBARÃ'), ('SANCOFERR')) v(n)
where not exists (select 1 from public.marcas m where upper(m.nome) = upper(v.n));

insert into public.produtos (codigo, descricao, unidade, categoria_id, medida, dn, aliquota_ipi, estoque_minimo)
select v.cod, v.descr, 'UN', 119, 'DN ' || v.dn, v.dn, 0, 20
  from (values ('TEJGSF-50X50', 'TÊ JGSF DN 50 X 50', 50), ('TEJGSF-350X100', 'TÊ JGSF DN 350 X 100', 350),
               ('TEJGSF-400X100', 'TÊ JGSF DN 400 X 100', 400)) v(cod, descr, dn)
 where not exists (select 1 from public.produtos p where p.codigo = v.cod and p.excluido_em is null);
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id)
select p.id, null, v.custo, 'ANGOLINI tabela vigente, cód. ' || v.ang || ' — ' || v.nome || ' (sem IPI; contagem do Victor 07/12/2026)',
       'e7c76f8e-9885-429a-bd17-a3761c36b594'
  from (values ('TEJGSF-50X50', 247.2292, '127.01', 'TE FD BBF JGSF DN 50 X 50'),
               ('TEJGSF-350X100', 1779.8280, '127.27', 'TE FD BBF JGSF DN 350 X 100 JGSF'),
               ('TEJGSF-400X100', 2231.9251, '127.31', 'TE FD BBF JGSF DN 400 X 100 JGSF')) v(cod, custo, ang, nome)
  join public.produtos p on p.codigo = v.cod and p.excluido_em is null
 where not exists (select 1 from public.custos c where c.produto_id = p.id);

-- saldo certo de cada marca (marca que não aparece na contagem e tem saldo = 0; PAM sempre incluída)
with contagem(cod, marca, qtd) as (values
  ('341932','PAM',16), ('342629','PAM',20), ('342022','PAM',30),
  ('E336692-05','PAM',10), ('E336692-05','MTSAN',11),
  ('TEJGS-0465','ANGOLINI',1),
  ('342007','PAM',18), ('336688','PAM',28), ('336688','ML',1),
  ('342010','PAM',35), ('342009','PAM',15), ('341792','PAM',10),
  ('E305928-06','PAM',8), ('E305928-06','ANGOLINI',1),
  ('TEJGS-0468','ANGOLINI',8),
  ('TEJGS-0472','CMC',2), ('TEJGS-0472','MTSAN',1),
  ('337112','ALDEBARÃ',2), ('337112','ANGOLINI',3),
  ('337113','PAM',9), ('E305904-05','MTSAN',8),
  ('337114','PAM',2), ('337114','ANGOLINI',4),
  ('E305936-07','PAM',3), ('E305936-07','ANGOLINI',3),
  ('337116','PAM',2), ('337117','PAM',2), ('337117','INAPI',1),
  ('337118','PAM',3), ('337118','SANCOFERR',1),
  ('TEJGSF-50X50','ANGOLINI',4),
  ('TEJGSF-0480','PAM',4), ('TEJGSF-0489','PAM',1), ('TEJGSF-0481','PAM',7),
  ('E318032-07','PAM',18), ('E305683-06','PAM',1), ('E305683-06','INAPI',1),
  ('342012','PAM',4), ('E318033-08','PAM',2), ('E318033-08','ANGOLINI',4),
  ('E305695-05','ANGOLINI',1), ('E305681-10','PAM',4), ('E305603-02','PAM',10),
  ('E305693-04','PAM',8), ('E305693-04','ANGOLINI',2),
  ('E305703-07','PAM',2), ('341794','PAM',1),
  ('TEJGSF-0497','INAPI',7),
  ('E305673-12','PAM',2), ('E305673-12','ANGOLINI',3),
  ('TEJGSF-350X100','ANGOLINI',2), ('TEJGSF-400X100','PAM',1)),
prods as (select distinct c.cod, p.id from contagem c join public.produtos p on p.codigo = c.cod and p.excluido_em is null),
marcas_prod as (  -- marcas da contagem + marcas que o produto já tem + PAM
  select pr.id, pr.cod, m.id marca_id, m.nome from prods pr
  join public.marcas m on m.nome = 'PAM'
     or m.nome in (select c.marca from contagem c where c.cod = pr.cod)
     or m.id in (select mv.marca_id from public.movimentos mv where mv.produto_id = pr.id
                  group by mv.marca_id having sum(public.sinal_movimento(mv.tipo) * mv.quantidade) <> 0)),
alvo as (
  select mp.id, mp.cod, jsonb_agg(jsonb_build_object('marca_id', mp.marca_id,
           'saldo', coalesce((select c.qtd from contagem c where c.cod = mp.cod and c.marca = mp.nome), 0))) saldos
    from marcas_prod mp group by mp.id, mp.cod)
select a.cod, public.corrigir_saldo(a.id, a.saldos, 'contagem dos tês JGS/JGSF do Victor em 07/12/2026') lancados from alvo a;
commit;
