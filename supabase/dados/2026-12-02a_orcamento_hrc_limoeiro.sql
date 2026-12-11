-- JÁ APLICADO em 02/12/2026 (orçamento id 502, nº 6; cliente id 3464). Não rodar de novo.
-- Orçamento HRC EMPREENDIMENTO IMOBILIARIO LTDA (CNPJ 26.048.531/0001-48, sem IE → não contribuinte), Loteamento
-- Santa Fé II, Limoeiro/PE (adutora de água). Vendedor Victor (admin). Cliente novo cadastrado aqui.
-- Fontes: E = estoque, P = tabela PAM CIF, N = Fanuel (custo cheio da tabela; desconto do item vai até 5%, os 7% não foram aplicados), F = tubo fabricado
-- (packages/regras/src/tubos.ts: (tubo TK9JGSAZ R$/m × L + (FA PAM + solda 3,14·DN·0,285) × flanges + adicional) × 1,05;
-- comprimento não informado pelo cliente → 3,00 m, padrão do sistema).
-- Fora: tampa articulada DN 700, tubo camisa DN 250, curvas/tubo PVC DeFoFo (não trabalhamos), registro automático (RAU)
-- DN 150, tê de redução com flange (sem medida/qtd) e tocos FF DN 150 de 7,70 / 13,00 / 16,40 / 31,50 m (> 6 m).
begin;
insert into public.clientes (documento, razao_social, endereco, cidade, uf, criado_por)
select '26048531000148', 'HRC EMPREENDIMENTO IMOBILIARIO LTDA', 'LOTEAMENTO SANTA FÉ II - ÀS MARGENS DA PE 50', 'LIMOEIRO', 'PE',
       'e7c76f8e-9885-429a-bd17-a3761c36b594'
where not exists (select 1 from public.clientes where documento = '26048531000148' and excluido_em is null);
update public.clientes set contribuinte_icms = false where documento = '26048531000148';

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);

-- custo do tubo fabricado (DN, L mm, flanges, adicional)
create temp table fab on commit drop as
select d.chave, round(((t.preco_com_ipi * d.mm / 1000.0) + (f.preco_com_ipi + round(3.14 * d.dn * 0.285, 4)) * d.fl + d.adic) * 1.05, 4) custo
from (values ('TUBO TFJGS.10 300 3000', 300, 3000, 1, 100), ('TUBO TFP.10 300 3000', 300, 3000, 1, 50),
             ('TUBO TFJGS.10/16 150 3000', 150, 3000, 1, 100), ('TUBO TFP.10/16 150 3000', 150, 3000, 1, 50),
             ('TUBO TFL.10/16 150 2900', 150, 2900, 2, 0), ('TUBO TFL.10/16 150 3600', 150, 3600, 2, 0),
             ('TUBO TFL.10/16 150 5200', 150, 5200, 2, 0)) d(chave, dn, mm, fl, adic)
join public.precos_vigentes t on t.marca = 'PAM' and t.modalidade = 'CIF' and t.descricao = 'TUBO TK9JGSAZ ' || d.dn || ' 6000'
join public.precos_vigentes f on f.marca = 'PAM' and f.modalidade = 'CIF'
 and f.descricao = case when d.dn <= 150 then 'FLANGE-AVULSO FA.10/16_SP ' || d.dn else 'FLANGE-AVULSO FA.10_SP ' || d.dn end;

create temp table spec (ord int, tipo text, chave text, qtd numeric) on commit drop;
insert into spec values
 (1,'E','342175',2),(2,'E','335960',1),(3,'P','E329057-07',1),(4,'E','E305936-07',1),
 (5,'F','TUBO TFJGS.10 300 3000',1),(6,'F','TUBO TFP.10 300 3000',1),
 (7,'P','347110',2),(8,'E','341871',4),(9,'P','320581',1),(10,'E','335957',3),(11,'N','FAN26-0060',2),
 (12,'P','311278',2),(13,'P','311399',2),(14,'P','E338350-01',3),(15,'P','E338350-02',6),(16,'E','351613',2),
 (17,'E','E318032-07',2),(18,'F','TUBO TFJGS.10/16 150 3000',3),(19,'F','TUBO TFP.10/16 150 3000',3),
 (20,'F','TUBO TFL.10/16 150 2900',1),(21,'F','TUBO TFL.10/16 150 3600',1),(22,'F','TUBO TFL.10/16 150 5200',1),
 (23,'E','300781',5),(24,'P','318699',2),(25,'E','306400',1),(26,'E','337767',1),
 (27,'E','EXTREMI-0520',1),(28,'P','E338347-02',1),(29,'P','313263',1),(30,'E','313278',1);

create temp table novo on commit drop as
select public.criar_orcamento((select id from public.clientes where documento = '26048531000148' and excluido_em is null)) id;
update public.orcamentos set obra = 'LOTEAMENTO SANTA FÉ II - LIMOEIRO/PE (ADUTORA DE ÁGUA)' where id = (select id from novo);

insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega, desconto)
select (select id from novo), s.ord, x.origem, x.marca, x.codigo, x.produto_id, x.descricao,
       case when x.descricao ~ '^ANEL' then 'BOR' when x.descricao ~ '^PARAFUSO' then 'AÇO'
            when x.descricao ~ '^(TOCO|TUBO TF)' then 'FF' else 'FFD' end,
       'ÁGUA', x.unidade, s.qtd, x.custo, x.ipi, 1, 0, x.entrega, x.desconto
  from spec s
  cross join lateral (
    select 'ESTOQUE' origem, null::text marca, p.codigo, p.id produto_id, e.descricao, e.unidade, e.valor_unitario custo,
           coalesce(p.aliquota_ipi, 0.0325) ipi, case when e.saldo >= s.qtd then 'IMEDIATO' else '15' end entrega, 0::numeric desconto
      from public.produtos p join public.estoque_valorizado e on e.id = p.id
     where s.tipo = 'E' and p.codigo = s.chave and p.excluido_em is null
    union all
    select 'TABELA', v.marca, v.codigo, null, v.descricao, case when v.unidade = 'M' then 'M' else 'UN' end,
           case when v.marca in ('ANGOLINI','FANUEL') then v.preco_sem_ipi else v.preco_com_ipi end,
           case when v.marca in ('ANGOLINI','FANUEL') then 0 else coalesce(v.ipi, 0.0325) end, '15',
           0::numeric
      from public.precos_vigentes v
     where s.tipo in ('P','N') and v.codigo = s.chave
       and v.marca = case when s.tipo = 'N' then 'FANUEL' else 'PAM' end and (s.tipo = 'N' or v.modalidade = 'CIF')
    union all
    select 'FABRICADO', 'MT', null, null, s.chave, 'UN', f.custo, 0.0325, '15', 0 from fab f where s.tipo = 'F' and f.chave = s.chave
  ) x;

select json_build_object('orcamento', (select row_to_json(o) from (select id, numero, versao, obra, cliente_nome, entrega_uf, cliente_contribuinte from public.orcamentos where id = (select id from novo)) o),
  'itens_spec', (select count(*) from spec), 'itens', (select count(*) from public.orcamento_itens where orcamento_id = (select id from novo)),
  'total', (select sum(quantidade * preco_com_ipi) from public.orcamento_itens where orcamento_id = (select id from novo)),
  'custo', (select sum(quantidade * custo_com_ipi) from public.orcamento_itens where orcamento_id = (select id from novo))) r;
commit;
