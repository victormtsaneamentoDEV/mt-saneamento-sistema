-- JÁ APLICADO em 23/11/2026. Não rodar de novo.
-- Recontagem do Victor (folha à mão, 23/11/2026): tubos ponta-bolsa K9 (água JGS e esgoto) e tampões Koru 600.
-- Nenhum existia no estoque → criados com o código SAP da PAM (código = SAP pelo gatilho), contados por barra de 6 m
-- (UN, "deixa por unidade msm"), custo da tabela PAM CIF vigente (id 7): tubo = preço do metro × 6; tampão = preço UN.
-- Tubo água DN 50: a PAM não tem na tabela → criado sem custo (aparece em Pendências → Sem valor).
-- Respostas do Victor: esgoto DN 250 = 34, água DN 500 = 16, tampão "SD" = sem descrição (KORUPAM_SE 600).
begin;
insert into public.categorias (nome)
select v.nome from (values ('TUBO ÁGUA K9 JGS'), ('TUBO ESGOTO K9'), ('TAMPÃO')) v(nome)
 where not exists (select 1 from public.categorias c where c.nome = v.nome);

create temp table rc (sap text, cat text, descricao text, dn int, qtd numeric, ipi numeric) on commit drop;
insert into rc values
  (null,         'TUBO ÁGUA K9 JGS', 'TUBO PONTA E BOLSA K9 JGS ÁGUA DN 50 (BARRA 6 M)',   50,  96, 0.0325),
  ('E341280-02', 'TUBO ÁGUA K9 JGS', 'TUBO PONTA E BOLSA K9 JGS ÁGUA DN 100 (BARRA 6 M)', 100, 106, 0.0325),
  ('E341281-02', 'TUBO ÁGUA K9 JGS', 'TUBO PONTA E BOLSA K9 JGS ÁGUA DN 200 (BARRA 6 M)', 200,  28, 0.0325),
  ('E339397-03', 'TUBO ÁGUA K9 JGS', 'TUBO PONTA E BOLSA K9 JGS ÁGUA DN 250 (BARRA 6 M)', 250,  25, 0.0325),
  ('E341282-02', 'TUBO ÁGUA K9 JGS', 'TUBO PONTA E BOLSA K9 JGS ÁGUA DN 300 (BARRA 6 M)', 300,  14, 0.0325),
  ('E341284-02', 'TUBO ÁGUA K9 JGS', 'TUBO PONTA E BOLSA K9 JGS ÁGUA DN 400 (BARRA 6 M)', 400,  40, 0.0325),
  ('E341285-02', 'TUBO ÁGUA K9 JGS', 'TUBO PONTA E BOLSA K9 JGS ÁGUA DN 500 (BARRA 6 M)', 500,  16, 0.0325),
  ('E341169-02', 'TUBO ÁGUA K9 JGS', 'TUBO PONTA E BOLSA K9 JGS ÁGUA DN 600 (BARRA 6 M)', 600,   6, 0.0325),
  ('E300959-01', 'TUBO ESGOTO K9',   'TUBO PONTA E BOLSA K9 ESGOTO DN 80 (BARRA 6 M)',    80, 259, 0.0325),
  ('E300984-01', 'TUBO ESGOTO K9',   'TUBO PONTA E BOLSA K9 ESGOTO DN 250 (BARRA 6 M)',  250,  34, 0.0325),
  ('E300992-01', 'TUBO ESGOTO K9',   'TUBO PONTA E BOLSA K9 ESGOTO DN 300 (BARRA 6 M)',  300,   1, 0.0325),
  ('E301002-01', 'TUBO ESGOTO K9',   'TUBO PONTA E BOLSA K9 ESGOTO DN 350 (BARRA 6 M)',  350,   2, 0.0325),
  ('E301012-01', 'TUBO ESGOTO K9',   'TUBO PONTA E BOLSA K9 ESGOTO DN 400 (BARRA 6 M)',  400,  32, 0.0325),
  ('E301031-01', 'TUBO ESGOTO K9',   'TUBO PONTA E BOLSA K9 ESGOTO DN 500 (BARRA 6 M)',  500,  16, 0.0325),
  ('E301041-01', 'TUBO ESGOTO K9',   'TUBO PONTA E BOLSA K9 ESGOTO DN 600 (BARRA 6 M)',  600,  14, 0.0325),
  ('338377',     'TAMPÃO',           'TAMPÃO KORU PAM ÁGUA 600',                          600,  22, 0),
  ('338368',     'TAMPÃO',           'TAMPÃO KORU PAM ESGOTO 600',                        600,  23, 0),
  ('338365',     'TAMPÃO',           'TAMPÃO KORU PAM SEM DESCRIÇÃO 600',                 600,   2, 0);

insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, aliquota_ipi)
select coalesce(r.sap, 'TUBOAGUA-0050'), r.sap, r.descricao, 'UN', c.id, r.dn, r.ipi
  from rc r join public.categorias c on c.nome = r.cat
 where not exists (select 1 from public.produtos p where p.excluido_em is null
                     and (p.codigo = coalesce(r.sap, 'TUBOAGUA-0050') or p.codigo_sap = r.sap or p.descricao = r.descricao));

insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select p.id, null, round(public.preco_tabela_na_unidade(i.preco_com_ipi, i.unidade, i.descricao, p.unidade), 4),
       'PAM tabela CIF 001-002 (01/09/2026) — ' || i.descricao || ', cód. ' || i.codigo
         || case when i.unidade = 'M' then ' (R$ ' || i.preco_com_ipi || '/M × 6 M = barra)' else '' end,
       'e7c76f8e-9885-429a-bd17-a3761c36b594', 'TABELA-7:' || i.codigo || ':' || left(p.id::text, 8)
  from rc r join public.produtos p on p.codigo_sap = r.sap and p.excluido_em is null
  join public.tabelas_preco_itens i on i.tabela_id = 7 and i.codigo = r.sap
 where not exists (select 1 from public.custos_vigentes v where v.produto_id = p.id and v.marca_id is null);

insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id, grupo)
select p.id, 1, 'INICIAL', r.qtd, 'Recontagem 23/11/2026 (folha do Victor: tubos e tampões)',
       'e7c76f8e-9885-429a-bd17-a3761c36b594', 'c2b7e4a9-6d3f-4f81-9a25-23e11b260001'::uuid
  from rc r join public.produtos p on p.descricao = r.descricao and p.excluido_em is null
 where not exists (select 1 from public.movimentos m where m.produto_id = p.id);

select json_agg(x order by x.categoria, x.dn) from (
  select c.nome categoria, p.codigo, p.descricao, p.dn, s.saldo,
         (select custo_com_ipi from public.custos_vigentes v where v.produto_id = p.id and v.marca_id is null) custo
    from rc r join public.produtos p on p.descricao = r.descricao and p.excluido_em is null
    join public.categorias c on c.id = p.categoria_id
    left join (select produto_id, sum(saldo) saldo from public.saldos_marca group by 1) s on s.produto_id = p.id) x;
select count(*) sobra_tabela from public.custos_pela_tabela(7) where produto ~ '^(TUBO PONTA|TAMPÃO KORU)';
commit;
