-- JÁ APLICADO em 23/11/2026. Não rodar de novo.
-- Itens sem valor achados na tabela PAM CIF vigente (id 7) — Victor: "pode gravar os 7 que batem".
-- VBW alavanca = BO VBW.10/16AL_FF_R39; reduções excêntricas 350×250 e 450×400 = RFF da PAM (só existe concêntrica).
-- Preenche o código SAP (o gatilho troca o código do produto) e grava o custo da tabela.
begin;
create temp table m (cod text, sap text) on commit drop;
insert into m values ('VBWALAV-0233','348954'),('VBWALAV-0234','348956'),('VBWALAV-0235','347965'),('VBWALAV-0236','348958'),
  ('VBWALAV-0237','351499'),('11e3e869','342126'),('d8189521','325057');
create temp table ids on commit drop as select p.id, m.sap from m join public.produtos p on p.codigo = m.cod and p.excluido_em is null;
update public.produtos p set codigo_sap = i.sap from ids i where p.id = i.id and p.codigo_sap is null;
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select i.id, null, t.preco_com_ipi, 'PAM tabela CIF 001-002 (01/09/2026) — ' || t.descricao || ', cód. ' || t.codigo,
       'e7c76f8e-9885-429a-bd17-a3761c36b594', 'TABELA-7:' || t.codigo || ':' || left(i.id::text, 8)
  from ids i join public.tabelas_preco_itens t on t.tabela_id = 7 and t.codigo = i.sap
 where not exists (select 1 from public.custos_vigentes v where v.produto_id = i.id and v.marca_id is null);
select json_agg(x) from (select p.codigo, p.codigo_sap, p.descricao, p.em_revisao,
  (select custo_com_ipi from public.custos_vigentes v where v.produto_id = p.id and v.marca_id is null) custo
  from ids i join public.produtos p on p.id = i.id) x;
commit;
