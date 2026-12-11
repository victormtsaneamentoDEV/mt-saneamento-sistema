-- JÁ APLICADO em 11/12/2026: orçamentos id 555 e 556 — APAGADOS no mesmo dia (Victor), ver 2026-12-11e. Não rodar de novo.
-- Orçamentos de estudo de 2 licitações marcadas "Tenho interesse" (Victor: "monte um orçamento
-- no sistema dos 3 separados só para eu dar uma olhada"). A 3ª (Sapucaia-PA, ferragens) não tem item nosso: sem orçamento.
-- Órgão público = não contribuinte (DIFAL de SP no preço). Margem padrão, CIF, custo PAM CIF pintada; tubo fabricado
-- sobre TK9JGSAZ + FA.10_SP (TFL = 2 flanges) × 1,05.
--  A) Comando da Aeronáutica (GAP-SJ), PE SRP 90003329/2026 (PNCP 00394429000100-1-003329/2026), São José dos Campos-SP:
--     gavetas R23FV_GTW (volante) DN 300 (itens 1 e 2), DN 200 (8"), 150, 100 e retenção dupla portinhola VRPD DN 100.
--  B) SAECIL Leme-SP, dispensa 421/2026: tubo FF flangeado DN 300 "barra" (cotado TFL 6 m) e luva de correr JM DN 300.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);

create temp table spec (orc text, ord int, tipo text, chave text, qtd numeric) on commit drop;
insert into spec values
 ('A',1,'P','E338355-02',3), ('A',2,'P','E338355-02',2), ('A',3,'P','E338351-02',6), ('A',4,'P','E338350-02',10),
 ('A',5,'P','E338349-02',15), ('A',6,'P','351610',20),
 ('B',1,'F','TUBO TFL.10 300 6000',4), ('B',2,'P','E334540-01',4);

create temp table fab on commit drop as
select 'TUBO TFL.10 300 6000'::text chave,
       round((t.preco_com_ipi * 6 + (f.preco_com_ipi + round(3.14 * 300 * 0.285, 4)) * 2) * 1.05, 4) custo
  from public.precos_vigentes t, public.precos_vigentes f
 where t.marca = 'PAM' and t.modalidade = 'CIF' and t.descricao = 'TUBO TK9JGSAZ 300 6000'
   and f.marca = 'PAM' and f.modalidade = 'CIF' and f.descricao = 'FLANGE-AVULSO FA.10_SP 300';

create temp table novo (orc text, id bigint) on commit drop;
insert into novo values ('A', public.criar_orcamento(null)), ('B', public.criar_orcamento(null));
update public.orcamentos o set cliente_nome = 'COMANDO DA AERONAUTICA - GAP SAO JOSE DOS CAMPOS', cliente_documento = '00394429000100',
       cliente_contribuinte = false, entrega_cidade = 'SÃO JOSÉ DOS CAMPOS', entrega_uf = 'SP',
       obra = 'PREGÃO ELETRÔNICO SRP 3329/2026 - VÁLVULAS PARA ETA/ECA (PNCP 00394429000100-1-003329/2026)'
  from novo n where n.orc = 'A' and o.id = n.id;
update public.orcamentos o set cliente_nome = 'SAECIL - SUPERINTENDENCIA DE AGUA E ESGOTO DA CIDADE DE LEME', cliente_documento = '46675997000180',
       cliente_contribuinte = false, entrega_cidade = 'LEME', entrega_uf = 'SP',
       obra = 'DISPENSA 421/2026 - ADUTORA DE ÁGUA BRUTA DN 300 (PNCP 46675997000180-1-000421/2026)'
  from novo n where n.orc = 'B' and o.id = n.id;

insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega, desconto)
select n.id, s.ord, x.origem, x.marca, x.codigo, x.descricao, 'FFD', 'ÁGUA', 'UN', s.qtd, x.custo, x.ipi, 1, 0, '15', 0
  from spec s join novo n on n.orc = s.orc
  cross join lateral (
    select 'TABELA' origem, v.marca, v.codigo, v.descricao, v.preco_com_ipi custo, coalesce(v.ipi, 0) ipi
      from public.precos_vigentes v where s.tipo = 'P' and v.marca = 'PAM' and v.modalidade = 'CIF' and v.codigo = s.chave
    union all
    select 'FABRICADO', 'MT', null, f.chave, f.custo, 0.0325 from fab f where s.tipo = 'F' and f.chave = s.chave) x;

select n.orc, o.id, o.numero, (select count(*) from public.orcamento_itens i where i.orcamento_id = o.id) itens,
       (select sum(i.quantidade * i.preco_com_ipi) from public.orcamento_itens i where i.orcamento_id = o.id) total,
       (select sum(i.quantidade * i.custo_com_ipi) from public.orcamento_itens i where i.orcamento_id = o.id) custo
  from public.orcamentos o join novo n on n.id = o.id order by 1;
commit;
