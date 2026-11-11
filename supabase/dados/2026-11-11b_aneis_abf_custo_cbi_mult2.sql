-- 11/11/2026 — pedido do Victor: anel ABF = custo × 2, arredondado para cima.
-- Custo = orçamento CBI nº 5642 (01/10/2026, cliente V E GOMES ARAUJO = MT; IPI isento, frete FOB).
-- Os valores antigos (planilha AppSheet, "ANG | ABF ... REVENDA") eram ≈ custo CBI × 2, ou seja, preço de venda:
-- ficam no histórico de custos; o vigente passa a ser o da CBI. DN 550 e 650: a CBI não cotou (seguem sem custo).
begin;
with a(dn, medida_cbi, custo) as (values
  (80, '85 x 130 x 3 mm', 2.40), (100, '105 x 152 x 3 mm', 3.00), (125, '130 x 178 x 3 mm', 3.99),
  (150, '155 x 208 x 3 mm', 4.10), (200, '205 x 263 x 3 mm', 5.10), (250, '255 x 318 x 3 mm', 5.90),
  (300, '305 x 366 x 3 mm', 9.90), (350, '355 x 426 x 3 mm', 12.90), (400, '405 x 477 x 3 mm', 14.90),
  (450, '455 x 525 x 3 mm', 20.99), (500, '505 x 582 x 3 mm', 21.90), (600, '605 x 682 x 3 mm', 39.90),
  (700, '705 x 797 x 5 mm', 115.00))
insert into public.custos (produto_id, custo_com_ipi, fonte, origem_id)
select p.id, a.custo,
       format('CBI orçamento nº 5642 (01/10/2026) — ARRUELA DE BORRACHA %sMM %s (IPI isento, frete FOB)', a.dn, a.medida_cbi),
       format('CBI-5642:DN%s', a.dn)
from a
join public.produtos p on p.dn = a.dn
join public.categorias k on k.id = p.categoria_id and k.nome = 'ANEL ABF'
where not exists (select 1 from public.custos c where c.origem_id = format('CBI-5642:DN%s', a.dn));

-- Preço de venda dos anéis ABF: custo × 2 (arredondado para cima no orçamento).
update public.produtos p set multiplicador = 2
from public.categorias k where k.id = p.categoria_id and k.nome = 'ANEL ABF';

select json_agg(json_build_object('desc', p.descricao, 'custo', e.valor_unitario, 'mult', p.multiplicador,
                                  'venda', case when e.valor_unitario is null then null else ceil(round(e.valor_unitario * p.multiplicador, 6)) end) order by p.dn)
from public.produtos p join public.categorias k on k.id = p.categoria_id and k.nome = 'ANEL ABF'
left join public.estoque_valorizado e on e.id = p.id;
commit;
