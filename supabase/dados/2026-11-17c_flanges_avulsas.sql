-- JÁ APLICADO em 17/11/2026 (9 flanges, 1.158 peças). Não rodar de novo.
-- Flanges avulsas PN 10 (PAM, versão SP com furação) — fotos dos paletes + "contagem fundo fábrica" do Victor, 17/11/2026.
-- Cria os produtos que faltam (categoria FLANGE AVULSO, código = SAP da PAM), custo da tabela PAM CIF vigente (id 7)
-- e lança o saldo inicial na marca PAM. DN 350 já existia (337782). Usadas pelos tubos fabricados (produto_flange).
begin;
create temp table fa (sap text, dn int, pn text, qtd numeric, origem text) on commit drop;
insert into fa values
 ('337768', 100, '10/16', 300, 'fundo 300'),
 ('337770', 150, '10/16', 100, 'palete 100'),
 ('337772', 200, '10',    137, 'paletes 75+50, fundo 10+2'),
 ('337775', 250, '10',     67, 'palete 42, fundo 25'),
 ('337779', 300, '10',     82, 'palete 25, fundo 51+3+3'),
 ('337782', 350, '10',     10, 'palete 10'),
 ('337785', 400, '10',     59, 'fundo 50+4+2+3'),
 ('337792', 500, '10',    184, 'paletes 10+10+4, fundo 150+10'),
 ('337795', 600, '10',    119, 'paletes 5+5+5, fundo 104');

insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn)
select f.sap, f.sap, 'FLANGE AVULSO PN 10 DN ' || f.dn, 'UN', c.id, f.dn, f.pn
  from fa f cross join public.categorias c
 where c.nome = 'FLANGE AVULSO' and not exists (select 1 from public.produtos p where p.codigo_sap = f.sap or p.codigo = f.sap);

insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select p.id, null, i.preco_com_ipi, 'PAM tabela CIF 001-002 (01/09/2026) — ' || i.descricao || ', cód. ' || i.codigo,
       'e7c76f8e-9885-429a-bd17-a3761c36b594', 'TABELA-7:' || i.codigo || ':' || left(p.id::text, 8)
  from fa f join public.produtos p on p.codigo_sap = f.sap and p.excluido_em is null
  join public.tabelas_preco_itens i on i.tabela_id = 7 and i.codigo = f.sap
 where not exists (select 1 from public.custos_vigentes c where c.produto_id = p.id and c.marca_id is null and c.custo_com_ipi = i.preco_com_ipi);

do $$ begin
  if (select count(*) from fa f join public.produtos p on p.codigo_sap = f.sap and p.excluido_em is null) <> 9 then raise exception 'esperava 9 produtos'; end if;
  if exists (select 1 from fa f join public.produtos p on p.codigo_sap = f.sap join public.movimentos m on m.produto_id = p.id) then raise exception 'flange já tem movimento'; end if;
end $$;

insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, observacoes, usuario_id, grupo)
select p.id, 1, 'INICIAL', f.qtd, 'Contagem das flanges avulsas (fotos dos paletes e contagem do fundo da fábrica, 17/11/2026)',
       f.origem, 'e7c76f8e-9885-429a-bd17-a3761c36b594', 'a3f0b6d2-5c1e-4e8a-9d47-1f17c0e2a611'::uuid
  from fa f join public.produtos p on p.codigo_sap = f.sap and p.excluido_em is null;

select p.codigo, p.descricao, p.pn, (select sum(saldo) from public.saldos_marca s where s.produto_id = p.id) saldo,
       (select custo_com_ipi from public.custos_vigentes c where c.produto_id = p.id and c.marca_id is null) custo
  from fa f join public.produtos p on p.codigo_sap = f.sap order by p.dn;
commit;
