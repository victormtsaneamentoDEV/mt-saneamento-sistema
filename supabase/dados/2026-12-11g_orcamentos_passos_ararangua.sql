-- JÁ APLICADO em 11/12/2026: orçamentos 558 (nº 16, Passos) e 559 (nº 17, Araranguá). Não rodar de novo.
-- Victor: "a que não for boa pode tirar; o resto pode fazer o orçamento".
-- Leme (23) descartada (preço acima do estimado); Araras (47) → Tenho interesse (orçamento 557).
-- A) SAAE Passos-MG, PE 112/2026 (PNCP 23278690000140-1-000112/2026), itens 62, 66, 67: registro BB cunha emborrachada
--    com cabeçote DN 100/150/250. A PAM não tem BB na tabela: cotado R23FC_GTW (flangeado, cabeçote) — conferir BB.
-- B) SAMAE Araranguá-SC, PE SRP 19/2026 (PNCP 82568221000125-1-000019/2026), item 3: toco FF PN 10 DN 400 × 4 m
--    (fabricado TK9JGSAZ 4 m + 2 × FA.10_SP × 1,05). Itens 1, 2 e 4 fora (PVC / curva e extremidade caras).
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);

create temp table novo (orc text, id bigint) on commit drop;
insert into novo values ('A', public.criar_orcamento(null)), ('B', public.criar_orcamento(null));
update public.orcamentos o set cliente_nome = 'SAAE - SERVICO AUTONOMO DE AGUA E ESGOTO DE PASSOS', cliente_documento = '23278690000140',
       cliente_contribuinte = false, entrega_cidade = 'PASSOS', entrega_uf = 'MG',
       obra = 'PREGÃO ELETRÔNICO 112/2026 - ITENS 62, 66 E 67 (PNCP 23278690000140-1-000112/2026)'
  from novo n where n.orc = 'A' and o.id = n.id;
update public.orcamentos o set cliente_nome = 'SAMAE - SERVICO AUTONOMO MUNICIPAL DE AGUA E ESGOTO DE ARARANGUA', cliente_documento = '82568221000125',
       cliente_contribuinte = false, entrega_cidade = 'ARARANGUÁ', entrega_uf = 'SC',
       obra = 'PREGÃO ELETRÔNICO SRP 19/2026 - ITEM 3, RECALQUE ETA II (PNCP 82568221000125-1-000019/2026)'
  from novo n where n.orc = 'B' and o.id = n.id;

insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega, desconto)
select n.id, s.ord, 'TABELA', 'PAM', v.codigo, v.descricao, 'FFD', 'ÁGUA', 'UN', s.qtd, v.preco_com_ipi, 0, 1, 0, '15', 0
  from novo n, (values (1,'E338349-01',2),(2,'E338350-01',3),(3,'E338353-01',2)) s(ord,cod,qtd), public.precos_vigentes v
 where n.orc = 'A' and v.marca='PAM' and v.modalidade='CIF' and v.codigo = s.cod
union all
select n.id, 1, 'FABRICADO', 'MT', null, 'TOCO TFL.10 400 4000', 'FFD', 'ÁGUA', 'UN', 2,
       round((t.preco_com_ipi * 4 + (f.preco_com_ipi + round(3.14 * 400 * 0.285, 4)) * 2) * 1.05, 4), 0.0325, 1, 0, '15', 0
  from novo n, public.precos_vigentes t, public.precos_vigentes f
 where n.orc = 'B' and t.marca='PAM' and t.modalidade='CIF' and t.descricao='TUBO TK9JGSAZ 400 6000'
   and f.marca='PAM' and f.modalidade='CIF' and f.descricao='FLANGE-AVULSO FA.10_SP 400';

update public.licitacoes set status = 'DESCARTADA', status_em = now() where id = 23;
update public.licitacoes set status = 'INTERESSE', status_em = now() where id = 47;

select n.orc, o.id, o.numero, i.ordem, i.descricao, i.quantidade, i.custo_com_ipi, i.preco_com_ipi
  from novo n join public.orcamentos o on o.id = n.id join public.orcamento_itens i on i.orcamento_id = o.id order by 1, 4;
commit;

-- Depois de ler os editais: Passos é "menor preço POR LOTE" (lote 21 com 2.500 registros de latão) e a dispensa de
-- Araras venceu em 12/08/2026 (tubo de 1,35 m) → descartadas. Orçamentos 557 e 558 apagados depois (Victor).
update public.licitacoes set status = 'DESCARTADA', status_em = now() where id in (47, 59);
select public.apagar_orcamento(557);  -- Araras
select public.apagar_orcamento(558);  -- Passos
