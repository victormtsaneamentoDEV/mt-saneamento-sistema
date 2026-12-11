-- JÁ APLICADO em 02/12/2026 (orçamentos 511–516 = nº 4 a 9 do Victor Araujo). Não rodar de novo.
-- Victor: "cada reservatório é uma proposta de orçamento para o mesmo cliente (VALLE METALURGICA), no nome do Victor
-- Araujo, só vai colocar o lugar correspondente da proposta" (lista LISTA_DE_MATERIAIS_FF_GERAL: 50, 100, 200, 300, 500 e
-- 1.000 m³). O orçamento 505 (50 + 100 m³ juntos) foi apagado na tela pelo Victor (14h39); aqui saem 6 orçamentos,
-- um por reservatório, e o "lugar" vai na obra. Tubos flangeados PN 10 = fabricados TFL (fórmula de tubos.ts; flange
-- PN 10/16 até DN 150, PN 10 acima); curvas 90° FF do estoque. Medida com milímetro quebrado vai na descrição (L=5,872 M).
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"6dabab07-cf65-4d0a-8c21-423e05429596","role":"authenticated"}',true);


create temp table spec (res text, obra text, ord int, tipo text, dn int, mm int, codigo text, qtd int) on commit drop;
insert into spec values
 ('50','RESERVATÓRIO 50 M³ (ENTRADA DN 80 E EXTRAVASOR DN 150)',1,'F',80,330,null,1),
 ('50',null,2,'F',80,3660,null,1),('50',null,3,'F',150,224,null,1),('50',null,4,'F',150,3000,null,1),
 ('50',null,5,'E',80,null,'341515',2),('50',null,6,'E',150,null,'333901',1),
 ('100','RESERVATÓRIO 100 M³ (ENTRADA DN 100 E EXTRAVASOR DN 200)',1,'F',100,330,null,1),
 ('100',null,2,'F',100,3660,null,1),('100',null,3,'F',200,224,null,1),('100',null,4,'F',200,3000,null,1),
 ('100',null,5,'E',100,null,'333976',2),('100',null,6,'E',200,null,'334192',1),
 ('200','RESERVATÓRIO 200 M³ (ENTRADA E EXTRAVASOR)',1,'F',100,650,null,1),
 ('200',null,2,'F',150,650,null,1),('200',null,3,'F',150,5872,null,1),('200',null,4,'F',200,450,null,1),
 ('200',null,5,'F',200,5300,null,1),('200',null,6,'E',150,null,'333901',2),('200',null,7,'E',200,null,'334192',1),
 ('300','RESERVATÓRIO 300 M³ (ENTRADA E EXTRAVASOR)',1,'F',150,650,null,1),
 ('300',null,2,'F',150,5872,null,1),('300',null,3,'F',200,450,null,1),('300',null,4,'F',200,5300,null,1),
 ('300',null,5,'E',150,null,'333901',2),('300',null,6,'E',200,null,'334192',1),
 ('500','RESERVATÓRIO 500 M³ (ENTRADA E EXTRAVASOR)',1,'F',150,650,null,1),
 ('500',null,2,'F',150,5872,null,1),('500',null,3,'F',200,450,null,1),('500',null,4,'F',200,5300,null,1),
 ('500',null,5,'E',150,null,'333901',2),('500',null,6,'E',200,null,'334192',1),
 ('1000','RESERVATÓRIO 1.000 M³ (ENTRADA E EXTRAVASOR)',1,'F',250,650,null,1),
 ('1000',null,2,'F',250,6000,null,1),('1000',null,3,'F',250,715,null,1),('1000',null,4,'F',300,450,null,1),
 ('1000',null,5,'F',300,6000,null,1),('1000',null,6,'F',300,290,null,1),
 ('1000',null,7,'E',250,null,'334190',2),('1000',null,8,'E',300,null,'318671',1);

create temp table novos (res text, id bigint) on commit drop;
do $$
declare r record; novo bigint;
begin
  for r in select res, obra from spec where obra is not null order by res::int loop
    novo := public.criar_orcamento((select id from public.clientes where documento = '42401706000105' and excluido_em is null));
    update public.orcamentos set obra = r.obra where id = novo;
    insert into novos values (r.res, novo);
  end loop;
end $$;

insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega)
select n.id, s.ord, x.origem, x.marca, x.codigo, x.produto_id, x.descricao,
       case when x.origem = 'FABRICADO' then 'FF' else 'FFD' end, 'ÁGUA', 'UN', s.qtd, x.custo, x.ipi, 1, 0, x.entrega
from spec s join novos n on n.res = s.res
cross join lateral (
  select 'ESTOQUE' origem, null::text marca, p.codigo, p.id produto_id, e.descricao, e.valor_unitario custo,
         coalesce(p.aliquota_ipi, 0.0325) ipi, case when e.saldo >= s.qtd then 'IMEDIATO' else '15' end entrega
    from public.produtos p join public.estoque_valorizado e on e.id = p.id
   where s.tipo = 'E' and p.codigo = s.codigo and p.excluido_em is null
  union all
  select 'FABRICADO', 'MT', null, null,
         'TUBO TFL.' || case when s.dn <= 150 then '10/16' else '10' end || ' ' || s.dn || ' ' || s.mm
           || case when s.mm % 10 <> 0 then ' L=' || replace(to_char(s.mm / 1000.0, 'FM0.000'), '.', ',') || ' M' else '' end,
         round(((t.preco_com_ipi * s.mm / 1000.0) + (f.preco_com_ipi + round(3.14 * s.dn * 0.285, 4)) * 2) * 1.05, 4),
         0.0325, '15'
    from public.precos_vigentes t, public.precos_vigentes f
   where s.tipo = 'F'
     and t.marca = 'PAM' and t.modalidade = 'CIF' and t.descricao = 'TUBO TK9JGSAZ ' || s.dn || ' 6000'
     and f.marca = 'PAM' and f.modalidade = 'CIF'
     and f.descricao = case when s.dn = 80 then 'FLANGE-AVULSO FA.10/16/25/40_SP 80'
                            when s.dn <= 150 then 'FLANGE-AVULSO FA.10/16_SP ' || s.dn else 'FLANGE-AVULSO FA.10_SP ' || s.dn end
) x;
commit;
