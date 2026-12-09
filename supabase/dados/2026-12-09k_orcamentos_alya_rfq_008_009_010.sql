-- JÁ APLICADO em 09/12/2026: orçamentos id 542 (nº 10, RFQ-008), 543 (nº 11, RFQ-009) e 544 (nº 12, RFQ-010), vendedor Victor.
-- Não rodar de novo. (O Marco já tinha o nº 23, id 528, com parte destas RFQs num só orçamento: ficou como estava.)
-- 3 orçamentos para ÁLYA CONSTRUTORA S.A. (RFQ-008, RFQ-009, RFQ-010; ramal de água; CIF Fortaleza/CE; prazo 16/12/2026).
-- Victor, 09/12/2026: "chegou proposta nova, tem de ferro fundido, FOFO e de aço carbono; na de aço carbono pegar só os
-- itens que a gente tem; fazer 3 propostas diferentes". Cliente sem CNPJ na solicitação: orçamento só com o nome.
-- Contribuinte não informado (sem DIFAL na conta até confirmar). Margem padrão 60%, tudo ÁGUA, mesma sequência da planilha.
-- Fontes: E = estoque (custo do cadastro; nome PAM ao lado); P = tabela PAM CIF (versão pintada quando existe);
-- A = Angolini (sem IPI); F = tubo fabricado sobre TK9JGSAZ (água): (tubo R$/m × L + (FA PAM + solda 3,14·DN·0,285)
-- × flanges + adicional) × 1,05 (packages/regras/src/tubos.ts; aba conta +1 flange; FP +R$ 50);
-- G = tubo DN 1200 Angolini por metro (configuração tubos_angolini: R$/m × L + flanges + usinagem × 1,3, sem IPI).
-- Suposições: "extremidade com flange" = flange-ponta EFP (pintada; veja a correção no fim); registro de gaveta sem acionamento
-- informado = com volante (R23FV_GTW); tubos DN 200 "comprimento útil" = flange-flange; "TÊ ... DN 600" = TFF 600 × 600;
-- PN 16 acima de DN 300 (curva DN 400, reduções 700 × 600 e 800 × 700) = PAM PN 16 (a Angolini só tem FF10).
-- RFQ-008 (aço carbono): só as 5 curvas de ferro fundido (8.2.9 a 8.2.13); tubos/conexões de aço, cap galvanizado e
-- filtro Y de aço ficaram fora (não trabalhamos).
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);

create temp table fab on commit drop as
select d.chave, round(((t.preco_com_ipi * d.mm / 1000.0) + (f.preco_com_ipi + round(3.14 * d.dn * 0.285, 4)) * d.fl + d.adic) * 1.05, 4) custo
from (values ('TUBO TFL.10 600 400', 600, 400, 2, 0, '10'), ('TUBO TFP.10 600 900', 600, 900, 1, 50, '10'),
             ('TUBO TFL.10 200 2000', 200, 2000, 2, 0, '10'), ('TUBO TFL.10 200 5800', 200, 5800, 2, 0, '10'),
             ('TUBO TFL.16 400 1000', 400, 1000, 2, 0, '16'), ('TUBO TFL.16 400 2490', 400, 2490, 2, 0, '16'),
             ('TUBO TFLAV.10 600 700', 600, 700, 3, 0, '10'),
             ('TUBO TFL.10 600 1110', 600, 1110, 2, 0, '10'), ('TUBO TFL.10 600 350', 600, 350, 2, 0, '10'),
             ('TUBO TFL.10 600 620', 600, 620, 2, 0, '10'), ('TUBO TFL.10 600 920', 600, 920, 2, 0, '10')
     ) d(chave, dn, mm, fl, adic, pn)
join public.precos_vigentes t on t.marca = 'PAM' and t.modalidade = 'CIF' and t.descricao = 'TUBO TK9JGSAZ ' || d.dn || ' 6000'
join public.precos_vigentes f on f.marca = 'PAM' and f.modalidade = 'CIF' and f.descricao = 'FLANGE-AVULSO FA.' || d.pn || '_SP ' || d.dn
union all
select 'TUBO TFL.10 1200 700',
       round((c.valor -> '1200' ->> 'metro')::numeric * 0.7 + (c.valor -> '1200' ->> 'ffFlanges')::numeric
             + (c.valor -> '1200' ->> 'ffUsinagem')::numeric * 1.3, 4)
  from public.configuracoes c where c.chave = 'tubos_angolini';

-- (lista, ordem, tipo, chave, qtd, nome) — C = RFQ-008, D = RFQ-009, E = RFQ-010
create temp table spec (lista text, ord int, tipo text, chave text, qtd numeric, nome text) on commit drop;
insert into spec values
 ('C',1,'E','334192',2,'CURVA-FLS C90FF.10 200'),
 ('C',2,'P','306089',20,null),
 ('C',3,'E','306161',2,'CURVA-FLS C90FF.10 600'),
 ('C',4,'P','306097',5,null),
 ('C',5,'P','306125',2,null),
 ('D',1,'P','311898',34,null),
 ('D',2,'P','311896',34,null),
 ('D',3,'P','311902',3,null),
 ('D',4,'P','311901',3,null),
 ('D',5,'F','TUBO TFL.10 600 400',2,null),
 ('D',6,'F','TUBO TFP.10 600 900',2,null),
 ('D',7,'F','TUBO TFL.10 200 2000',2,null),
 ('D',8,'F','TUBO TFL.10 200 5800',2,null),
 ('D',9,'F','TUBO TFL.16 400 1000',2,null),
 ('D',10,'F','TUBO TFL.16 400 2490',1,null),
 ('D',11,'P','325745',10,null),
 ('D',12,'P','327119',1,null),
 ('D',13,'P','306477',1,null),
 ('D',14,'P','312887',1,null),
 ('D',15,'P','312884',1,null),
 ('D',16,'P','312887',1,null),
 ('D',17,'P','335967',1,null),
 ('D',18,'P','335963',3,null),
 ('D',19,'P','311387',1,null),
 ('D',20,'P','311391',1,null),
 ('D',21,'P','E338355-02',1,null),
 ('D',22,'P','E338351-02',15,null),
 ('D',23,'P','E338355-02',15,null),
 ('D',24,'P','E338352-02',1,null),
 ('D',25,'P','E338356-02',1,null),
 ('D',26,'A','129.66',1,'TÊ-FLS TFF.10 600 600'),
 ('D',27,'A','129.66',1,'TÊ-FLS TFF.10 600 600'),
 ('D',28,'F','TUBO TFLAV.10 600 700',1,null),
 ('E',1,'G','TUBO TFL.10 1200 700',1,null),
 ('E',2,'F','TUBO TFL.10 600 1110',1,null),
 ('E',3,'F','TUBO TFL.10 600 350',1,null),
 ('E',4,'F','TUBO TFL.10 600 620',1,null),
 ('E',5,'F','TUBO TFL.10 600 920',1,null);

create temp table novo (lista text, id bigint) on commit drop;
insert into novo select 'C', public.criar_orcamento(null);
insert into novo select 'D', public.criar_orcamento(null);
insert into novo select 'E', public.criar_orcamento(null);
update public.orcamentos o set cliente_nome = 'ÁLYA CONSTRUTORA S.A.', entrega_cidade = 'FORTALEZA', entrega_uf = 'CE',
       obra = case n.lista when 'C' then 'RFQ-008 - TUBOS AÇO CARBONO (ITENS EM FERRO FUNDIDO)'
                           when 'D' then 'RFQ-009 - TUBOS FERRO FUNDIDO DÚCTIL' else 'RFQ-010 - TUBOS FOFO' end
  from novo n where o.id = n.id;

insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega, desconto)
select n.id, s.ord, x.origem, x.marca, x.codigo, x.produto_id, x.descricao,
       case when x.descricao ~ '^(TOCO|TUBO)' then 'FF' else 'FFD' end,
       'ÁGUA', x.unidade, s.qtd, x.custo, x.ipi, 1, 0, x.entrega, 0
  from spec s join novo n on n.lista = s.lista
  cross join lateral (
    select 'ESTOQUE' origem, null::text marca, p.codigo, p.id produto_id, coalesce(s.nome, e.descricao) descricao, e.unidade,
           e.valor_unitario custo, coalesce(p.aliquota_ipi, 0.0325) ipi,
           case when e.saldo >= s.qtd then 'IMEDIATO' else '15' end entrega
      from public.produtos p join public.estoque_valorizado e on e.id = p.id
     where s.tipo = 'E' and p.codigo = s.chave and p.excluido_em is null
    union all
    select 'TABELA', v.marca, v.codigo, null, coalesce(s.nome, v.descricao), case when v.unidade = 'M' then 'M' else 'UN' end,
           case when v.marca = 'ANGOLINI' then v.preco_sem_ipi else v.preco_com_ipi end,
           case when v.marca = 'ANGOLINI' then 0 else coalesce(v.ipi, 0.0325) end, '15'
      from public.precos_vigentes v
     where s.tipo in ('P','A') and v.codigo = s.chave
       and v.marca = case when s.tipo = 'A' then 'ANGOLINI' else 'PAM' end and (s.tipo = 'A' or v.modalidade = 'CIF')
    union all
    select 'FABRICADO', 'MT', null, null, s.chave, 'UN', f.custo, 0.0325, '15' from fab f where s.tipo = 'F' and f.chave = s.chave
    union all
    select 'AVULSO', 'ANGOLINI', null, null, s.chave, 'UN', f.custo, 0, '30' from fab f where s.tipo = 'G' and f.chave = s.chave
  ) x;

commit;

-- JÁ APLICADO em 09/12/2026 (Victor mandou o CNPJ): cliente cadastrado (id 3469) pelos dados públicos do CNPJ
-- (matriz no Rio de Janeiro/RJ; IE ativa no CE usada no cadastro → contribuinte pela regra da IE) e ligado aos nº 10, 11
-- e 12. Contribuinte → sem DIFAL; preços não mudaram (margem 60%).
begin;
insert into public.clientes (documento, razao_social, ie, endereco, bairro, cidade, uf, cep, criado_por)
select '33412792000160', 'ALYA CONSTRUTORA S/A', '068360479', 'RUA SANTA LUZIA, 651, PAV 21', 'CENTRO', 'RIO DE JANEIRO', 'RJ', '20030041',
       'e7c76f8e-9885-429a-bd17-a3761c36b594'
where not exists (select 1 from public.clientes where documento = '33412792000160' and excluido_em is null);
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
update public.orcamentos o set cliente_id = c.id, cliente_nome = c.razao_social, cliente_documento = c.documento,
       cliente_ie = c.ie, cliente_contribuinte = c.contribuinte_icms
  from public.clientes c where c.documento = '33412792000160' and c.excluido_em is null and o.id in (542, 543, 544);
commit;

-- JÁ APLICADO em 09/12/2026 (Victor: "por que está puxando SP?"): as extremidades DN 300 do nº 11 (itens 11 e 12) tinham
-- entrado na versão SP; a pintada existe com o prefixo "EXTRE-FL-PTA" (a busca só olhou "EXTREMIDADE-FL"). Trocadas pela
-- pintada: EFP.10 300 (306416, R$ 1.060,07) e EFP.16 300 (306418, R$ 1.082,84). Total do nº 11: R$ 711.853 → R$ 712.440.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
update public.orcamento_itens i set codigo_fornecedor = v.codigo, descricao = v.descricao, custo_com_ipi = v.preco_com_ipi
  from public.precos_vigentes v
 where i.orcamento_id = 543 and v.marca = 'PAM' and v.modalidade = 'CIF'
   and ((i.codigo_fornecedor = '325745' and v.codigo = '306416') or (i.codigo_fornecedor = '327119' and v.codigo = '306418'));
commit;

-- JÁ APLICADO em 09/12/2026 (Victor: item da Angolini = coluna "UNITÁRIO C/IPI" de ÁGUA da tabela FOB, com IPI): curva
-- C90FF.10 600 do nº 10 (Angolini 27.14: R$ 10.684,91 sem IPI → R$ 11.032,16 c/ IPI 3,25%) e os 2 tês TFF.10 600 600 do
-- nº 11 (129.66: R$ 14.000,91 → R$ 14.455,94). Margem 60% reaplicada. nº 10: R$ 121.878 → R$ 122.990; nº 11: R$ 712.440 →
-- R$ 713.896. O tubo DN 1200 (planilha de tubos da Angolini por metro) ficou como estava.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
select set_config('mt.aplicar_margem','1',true);
update public.orcamento_itens i set custo_com_ipi = v.preco_com_ipi, aliquota_ipi = v.ipi
  from public.precos_vigentes v
 where v.marca = 'ANGOLINI' and ((i.orcamento_id = 542 and i.ordem = 3 and v.codigo = '27.14')
                               or (i.orcamento_id = 543 and i.ordem in (26, 27) and v.codigo = '129.66'));
commit;

-- JÁ APLICADO em 10/12/2026 (Victor: regra PN 16/25 sobre a tabela Angolini; "pode trocar os 3"): peças PN 16 acima de
-- DN 300 que tinham entrado pela PAM PN 16 passam a Angolini PN 10 c/ IPI + 25% (2 flanges), nome PAM mantido, margem 60%:
-- nº 10 #5 C90FF.16 400 (27.11: R$ 4.322,40 → custo R$ 5.403,00; preço R$ 10.569 → R$ 8.645);
-- nº 11 #19 RFF.16 700 600 (109.60: → R$ 9.225,17; R$ 19.364 → R$ 14.761) e #20 RFF.16 800 700 (109.80: → R$ 13.408,59;
-- R$ 21.333 → R$ 21.454). Totais: nº 10 R$ 122.990 → R$ 119.142; nº 11 R$ 713.896 → R$ 709.414.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
select set_config('mt.aplicar_margem','1',true);
update public.orcamento_itens i set marca = 'ANGOLINI', origem = 'TABELA', codigo_fornecedor = v.codigo,
       custo_com_ipi = round(v.preco_com_ipi * 1.25, 4), aliquota_ipi = v.ipi
  from public.precos_vigentes v
 where v.marca = 'ANGOLINI' and ((i.orcamento_id = 543 and i.ordem = 19 and v.codigo = '109.60')
                               or (i.orcamento_id = 543 and i.ordem = 20 and v.codigo = '109.80')
                               or (i.orcamento_id = 542 and i.ordem = 5 and v.codigo = '27.11'));
commit;

-- JÁ APLICADO em 10/12/2026 (Victor: as propostas da Álya têm que seguir as regras enviadas): tubo Angolini DN 1200 FF
-- 0,70 m do nº 12 pela coluna I "C/IPI" (R$ 41.344,32 → R$ 42.688,01, IPI 3,25%), margem 60%: R$ 66.151 → R$ 68.301.
-- Total do nº 12: R$ 95.302 → R$ 97.452.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
select set_config('mt.aplicar_margem','1',true);
update public.orcamento_itens set custo_com_ipi = round(custo_com_ipi * 1.0325, 4), aliquota_ipi = 0.0325
 where orcamento_id = 544 and ordem = 1 and marca = 'ANGOLINI' and aliquota_ipi = 0;
commit;
