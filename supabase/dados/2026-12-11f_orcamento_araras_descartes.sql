-- JÁ APLICADO em 11/12/2026: orçamento id 557 (nº 15). Não rodar de novo.
-- Victor: "pode montar o de araras e descartar os outros".
-- Orçamento: SAEMA Araras-SP, dispensa 869/2026 (PNCP 44699908000100-1-000869/2026), na ordem do edital:
--   1 curva FF 45° PN 10 DN 300, 1 curva FF 90° DN 300, 1 tubo FD FF DN 300 (comprimento não informado: cotado TFL 6 m).
-- Órgão público = não contribuinte; custo PAM CIF pintada; tubo fabricado TK9JGSAZ + 2 × FA.10_SP × 1,05.
-- Descartadas: Araranguá-SC (56), Passos-MG (59), Leme-SP (23).
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);

create temp table fab on commit drop as
select round((t.preco_com_ipi * 6 + (f.preco_com_ipi + round(3.14 * 300 * 0.285, 4)) * 2) * 1.05, 4) custo
  from public.precos_vigentes t, public.precos_vigentes f
 where t.marca = 'PAM' and t.modalidade = 'CIF' and t.descricao = 'TUBO TK9JGSAZ 300 6000'
   and f.marca = 'PAM' and f.modalidade = 'CIF' and f.descricao = 'FLANGE-AVULSO FA.10_SP 300';

create temp table novo on commit drop as select public.criar_orcamento(null) id;
update public.orcamentos o set cliente_nome = 'SAEMA - SERVICO DE AGUA E ESGOTO DO MUNICIPIO DE ARARAS', cliente_documento = '44699908000100',
       cliente_contribuinte = false, entrega_cidade = 'ARARAS', entrega_uf = 'SP',
       obra = 'DISPENSA 869/2026 - 3ª BOMBA EEAB MOGI-GUAÇU (PNCP 44699908000100-1-000869/2026)'
  from novo n where o.id = n.id;

insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega, desconto)
select n.id, 1, 'TABELA', 'PAM', v.codigo, v.descricao, 'FFD', 'ÁGUA', 'UN', 1, v.preco_com_ipi, coalesce(v.ipi,0), 1, 0, '15', 0
  from novo n, public.precos_vigentes v where v.marca='PAM' and v.modalidade='CIF' and v.descricao='CURVA-FLS C45FF.10 300'
union all
select n.id, 2, 'TABELA', 'PAM', v.codigo, v.descricao, 'FFD', 'ÁGUA', 'UN', 1, v.preco_com_ipi, coalesce(v.ipi,0), 1, 0, '15', 0
  from novo n, public.precos_vigentes v where v.marca='PAM' and v.modalidade='CIF' and v.descricao='CURVA-FLS C90FF.10 300'
union all
select n.id, 3, 'FABRICADO', 'MT', null, 'TUBO TFL.10 300 6000', 'FFD', 'ÁGUA', 'UN', 1, f.custo, 0.0325, 1, 0, '15', 0
  from novo n, fab f;

update public.licitacoes set status = 'DESCARTADA', status_em = now() where id in (56, 59, 23);

select o.id, o.numero, i.ordem, i.descricao, i.custo_com_ipi, i.preco_com_ipi
  from public.orcamentos o join novo n on n.id = o.id join public.orcamento_itens i on i.orcamento_id = o.id order by i.ordem;
commit;

-- Depois (Victor: "os que forem, marca com interesse"): Passos (válvulas BB DN 100/150/250) e Araranguá (toco FF DN 400
-- × 4 m) cabem no estimado por item → voltaram para "Tenho interesse".
update public.licitacoes set status = 'INTERESSE', status_em = now() where id in (56, 59);
