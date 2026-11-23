-- JÁ APLICADO em 23/11/2026. Não rodar de novo.
-- Victor: tubo esgoto DN 100 tem 45 barras (não existia → criado) e "arruma por metros, todas as barras ponta
-- bolsa têm 6 M". Todos os tubos ponta e bolsa K9 (água e esgoto) passam a unidade M:
--   saldo × 6 (AJUSTE_ENTRADA de 5 × barras, motivo "Conversão barra → metro"), custo = preço do metro da PAM CIF
--   vigente (id 7), descrição "(BARRAS DE 6 M)", estoque mínimo 30 M (= 5 barras). Nenhum orçamento/pedido usava.
begin;
-- 1) tubo esgoto DN 100: 45 barras (ainda em UN; converte junto abaixo)
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, aliquota_ipi)
select 'E300962-01', 'E300962-01', 'TUBO PONTA E BOLSA K9 ESGOTO DN 100 (BARRA 6 M)', 'UN', c.id, 100, 0.0325
  from public.categorias c where c.nome = 'TUBO ESGOTO K9'
   and not exists (select 1 from public.produtos p where p.codigo_sap = 'E300962-01' and p.excluido_em is null);
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id, grupo)
select p.id, 1, 'INICIAL', 45, 'Victor 23/11/2026: tubo esgoto DN 100 tem 45 barras', 'e7c76f8e-9885-429a-bd17-a3761c36b594',
       'c2b7e4a9-6d3f-4f81-9a25-23e11b260003'::uuid
  from public.produtos p where p.codigo_sap = 'E300962-01' and p.excluido_em is null
   and not exists (select 1 from public.movimentos m where m.produto_id = p.id);

-- 2) conversão barra → metro
create temp table tb on commit drop as
select p.id, p.codigo_sap from public.produtos p join public.categorias c on c.id = p.categoria_id
 where c.nome in ('TUBO ÁGUA K9 JGS', 'TUBO ESGOTO K9') and p.excluido_em is null and p.unidade = 'UN';

insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id, grupo)
select s.produto_id, s.marca_id, 'AJUSTE_ENTRADA', s.saldo * 5,
       'Conversão barra → metro (barra de 6 M): ' || s.saldo::int || ' barras = ' || (s.saldo * 6)::int || ' M',
       'e7c76f8e-9885-429a-bd17-a3761c36b594', 'c2b7e4a9-6d3f-4f81-9a25-23e11b260004'::uuid
  from public.saldos_marca s join tb on tb.id = s.produto_id where s.saldo > 0;

update public.produtos p set unidade = 'M', estoque_minimo = 30,
       descricao = replace(p.descricao, '(BARRA 6 M)', '(BARRAS DE 6 M)')
  from tb where p.id = tb.id;

insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select tb.id, null, i.preco_com_ipi, 'PAM tabela CIF 001-002 (01/09/2026) — ' || i.descricao || ', cód. ' || i.codigo || ' (por metro)',
       'e7c76f8e-9885-429a-bd17-a3761c36b594', 'TABELA-7:' || i.codigo || ':M:' || left(tb.id::text, 8)
  from tb join public.tabelas_preco_itens i on i.tabela_id = 7 and i.codigo = tb.codigo_sap;

select json_agg(x order by x.descricao) from (select p.codigo, p.descricao, p.unidade, s.saldo,
  (select custo_com_ipi from public.custos_vigentes v where v.produto_id = p.id and v.marca_id is null) custo
  from tb join public.produtos p on p.id = tb.id
  left join (select produto_id, sum(saldo) saldo from public.saldos_marca group by 1) s on s.produto_id = p.id) x;
select count(*) sobra from public.custos_pela_tabela(7) c join tb on tb.id = c.produto_id;
commit;
