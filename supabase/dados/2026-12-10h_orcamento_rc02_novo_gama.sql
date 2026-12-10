-- JÁ APLICADO em 10/12/2026: orçamento id 552 (nº 14), 112 itens, total R$ 1.103.489, vendedor Victor. Não rodar de novo.
-- RC-02/2026 — CONSÓRCIO SES/NOVO GAMA (CNPJ 62.321.833/0001-01), via El Shadday Representações. Água, obra Saneago,
-- entrega na obra em Novo Gama-GO. Victor, 10/12/2026: "vamos fazer essa proposta… sem erros". Cliente sem cadastro:
-- orçamento só com nome e CNPJ; contribuinte não informado (sem DIFAL até confirmar). Margem padrão, CIF Novo Gama,
-- mesma sequência da planilha (itens que não cotamos ficam de fora).
-- Fontes: P = tabela PAM CIF (pintada) até DN 300; A = Angolini c/ IPI (água) acima de DN 300, nome padrão PAM
-- (sem a peça na Angolini: C11 JGS 450, EFJGS 450, TFF 450×100 = PAM); F = fabricado sobre TK9JGSAZ + FA.10_SP
-- (TFP 1 flange + 50, TFL 2 flanges; TCL = ponta-ponta por metro); E = estoque (Gibault). Redução FF PN 16 400×300 =
-- Angolini PN 10 + 25% (2 flanges). JTE DN 450: a PAM não tem KIT_JTE 450 — usado o kit DN 500 (conferir).
-- Itens 49, 50 e 54 vieram "1,50 PC": cotados 2 UN (peça não divide). Fora: RCJEC DN 350 (sem válvula de bolsa 350), PMS/PMSI/PSSI (Barbara), LUH, HQC, MIH, CQUAW DN 800, mangote flexível.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);

create temp table fab on commit drop as
select d.chave, round(((t.preco_com_ipi * d.mm / 1000.0) + coalesce(f.preco_com_ipi + round(3.14 * d.dn * 0.285, 4), 0) * d.fl + d.adic) * 1.05, 4) custo,
       case when d.fl = 0 then 'M' else 'UN' end unidade
from (values ('TUBO TFP.10 450 1000',450,1000,1,50), ('TUBO TFP.10 300 1500',300,1500,1,50), ('TUBO TFP.10 250 1500',250,1500,1,50),
             ('TUBO TFP.10 400 5800',400,5800,1,50), ('TUBO TFP.10 100 1000',100,1000,1,50), ('TUBO TCL 300',300,1000,0,0),
             ('TUBO TFL.10 200 1500',200,1500,2,0), ('TUBO TFP.10 200 1000',200,1000,1,50), ('TUBO TFP.10 200 2500',200,2500,1,50),
             ('TUBO TCL 500',500,1000,0,0), ('TUBO TFL.10 100 5000',100,5000,2,0), ('TUBO TFL.10 200 1000',200,1000,2,0),
             ('TUBO TFL.10 100 1500',100,1500,2,0), ('TUBO TFL.10 300 2500',300,2500,2,0), ('TUBO TFP.10 100 3500',100,3500,1,50),
             ('TUBO TFP.10 500 3000',500,3000,1,50), ('TUBO TFP.10 300 4000',300,4000,1,50), ('TUBO TFL.10 200 2000',200,2000,2,0),
             ('TUBO TFL.10 250 1500',250,1500,2,0), ('TUBO TFL.10 100 2500',100,2500,2,0), ('TUBO TFL.10 250 3500',250,3500,2,0),
             ('TUBO TFP.10 100 1400',100,1400,1,50), ('TUBO TFL.10 100 800',100,800,2,0)
     ) d(chave, dn, mm, fl, adic)
join public.precos_vigentes t on t.marca = 'PAM' and t.modalidade = 'CIF' and t.descricao = 'TUBO TK9JGSAZ ' || d.dn || ' 6000'
left join public.precos_vigentes f on d.fl > 0 and f.marca = 'PAM' and f.modalidade = 'CIF'
 and f.descricao = case when d.dn <= 150 then 'FLANGE-AVULSO FA.10/16_SP ' else 'FLANGE-AVULSO FA.10_SP ' end || d.dn;

-- (ordem, tipo, chave, qtd, nome, kit JTE, kits por peça, fator de custo)
create temp table spec (ord int, tipo text, chave text, qtd numeric, nome text, kit text, kits int, fator numeric default 1) on commit drop;
insert into spec (ord, tipo, chave, qtd, nome, kit, kits, fator) values
 (1,'P','E334312-04',30,null,null,0,1), (2,'P','E316006-01',5,null,null,0,1), (3,'P','306089',2,null,null,0,1),
 (4,'P','304809',2,null,null,0,1), (5,'A','109.37',2,'REDUÇÃO-FLS RFF.16 400 300',null,0,1.25), (6,'P','E304718-11',8,null,null,0,1),
 (7,'A','23.12',1,'CURVA-BOL C90JGS 450','E305441-01',2,1), (8,'P','E333977-08',16,null,null,0,1),
 (9,'A','32.12',8,'CURVA-BOL C45JGS 450','E305441-01',2,1), (10,'P','E334538-06',46,null,null,0,1),
 (11,'A','37.12',9,'CURVA-BOL C22JGS 450',null,0,1), (12,'P','311468',2,null,null,0,1), (13,'P','306357',3,null,null,0,1),
 (14,'P','306346',1,null,null,0,1), (15,'P','306353',1,null,null,0,1), (16,'A','45.12',1,'EXTRE-FL-PTA EFPAV.10 400',null,0,1),
 (17,'F','TUBO TFP.10 450 1000',1,null,null,0,1), (18,'P','E351371-02',1,null,null,0,1), (20,'P','E329057-07',2,null,null,0,1),
 (23,'P','E316009-01',1,null,null,0,1), (30,'P','311898',2,null,null,0,1), (31,'P','311874',1,null,null,0,1),
 (32,'P','E334186-06',1,null,null,0,1), (33,'P','E304718-11',3,null,null,0,1), (34,'P','306089',3,null,null,0,1),
 (35,'A','27.11',2,'CURVA-FLS C90FF.10 400',null,0,1), (36,'P','334190',1,null,null,0,1), (37,'P','333976',4,null,null,0,1),
 (38,'P','306402',1,null,null,0,1), (39,'F','TUBO TFP.10 300 1500',3,null,null,0,1), (40,'F','TUBO TFP.10 250 1500',1,null,null,0,1),
 (41,'F','TUBO TFP.10 400 5800',1,null,null,0,1), (42,'F','TUBO TFP.10 100 1000',1,null,null,0,1), (43,'P','312482',3,null,null,0,1),
 (44,'P','306416',3,null,null,0,1), (45,'P','E305351-08',3,null,null,0,1), (46,'F','TUBO TCL 300',6,null,null,0,1),
 (47,'E','JGIBAULT-300',3,null,null,0,1), (48,'P','311310',3,null,null,0,1), (49,'F','TUBO TFL.10 200 1500',2,null,null,0,1),
 (50,'F','TUBO TFP.10 200 1000',2,null,null,0,1), (51,'E','JGIBAULT-200',3,null,null,0,1), (52,'P','306408',3,null,null,0,1),
 (53,'P','306055',3,null,null,0,1), (54,'F','TUBO TFP.10 200 2500',2,null,null,0,1), (55,'P','306412',2,null,null,0,1),
 (56,'P','306416',2,null,null,0,1), (57,'P','E334539-01',1,null,null,0,1), (58,'P','E334540-01',1,null,null,0,1),
 (59,'P','312302',3,null,null,0,1), (60,'P','312262',12,null,null,0,1), (61,'P','312262',22,null,null,0,1),
 (62,'P','333976',12,null,null,0,1), (63,'P','304808',68,null,null,0,1), (64,'P','304793',1,null,null,0,1),
 (65,'P','311870',1,null,null,0,1), (66,'P','333976',1,null,null,0,1), (67,'P','E316009-01',6,null,null,0,1),
 (68,'F','TUBO TCL 500',9.4,null,null,0,1), (69,'P','311870',10,null,null,0,1), (70,'P','312197',3,null,null,0,1),
 (71,'A','43.13',2,'EXTRE-FL-PTA EFP.10 500',null,0,1), (72,'P','E304718-11',1,null,null,0,1), (73,'P','E336011-01',2,null,null,0,1),
 (74,'P','312260',1,null,null,0,1), (75,'P','306089',4,null,null,0,1), (76,'P','305455',2,null,null,0,1),
 (77,'P','335956',4,null,null,0,1), (78,'A','27.13',2,'CURVA-FLS C90FF.10 500',null,0,1), (79,'P','335958',2,null,null,0,1),
 (80,'P','335960',2,null,null,0,1), (81,'P','311882',4,null,null,0,1), (82,'F','TUBO TFL.10 100 5000',4,null,null,0,1),
 (83,'F','TUBO TFL.10 200 1000',2,null,null,0,1), (84,'F','TUBO TFL.10 100 1500',4,null,null,0,1),
 (85,'F','TUBO TFL.10 300 2500',1,null,null,0,1), (86,'F','TUBO TFP.10 100 3500',2,null,null,0,1),
 (87,'F','TUBO TFP.10 200 1000',2,null,null,0,1), (88,'F','TUBO TFP.10 500 3000',2,null,null,0,1),
 (89,'F','TUBO TFP.10 100 1000',1,null,null,0,1), (90,'F','TUBO TFP.10 300 4000',1,null,null,0,1), (91,'P','334192',6,null,null,0,1),
 (92,'F','TUBO TFL.10 200 2000',2,null,null,0,1), (93,'P','311898',2,null,null,0,1), (94,'P','333976',5,null,null,0,1),
 (95,'F','TUBO TFL.10 250 1500',3,null,null,0,1), (96,'F','TUBO TFP.10 300 1500',1,null,null,0,1), (97,'P','334190',3,null,null,0,1),
 (98,'P','335959',3,null,null,0,1), (99,'P','335960',1,null,null,0,1), (100,'P','311326',3,null,null,0,1),
 (101,'P','312270',3,null,null,0,1), (102,'P','312254',1,null,null,0,1), (103,'P','311898',1,null,null,0,1),
 (104,'P','311896',1,null,null,0,1), (105,'F','TUBO TFL.10 100 2500',1,null,null,0,1), (106,'P','333976',1,null,null,0,1),
 (107,'P','311302',3,null,null,0,1), (108,'P','306487',1,null,null,0,1), (109,'F','TUBO TFL.10 250 3500',3,null,null,0,1),
 (110,'P','E333899-01',2,null,null,0,1), (111,'P','E333975-01',1,null,null,0,1), (112,'P','E341280-02',102,null,null,0,1),
 (113,'P','E333977-08',4,null,null,0,1), (114,'P','E304718-11',4,null,null,0,1), (115,'A','108.41',2,'REDUÇÃO-BOL RJM 400 300',null,0,1),
 (116,'P','E333975-01',1,null,null,0,1), (117,'F','TUBO TFP.10 100 1400',1,null,null,0,1), (118,'P','312197',4,null,null,0,1),
 (119,'P','333976',9,null,null,0,1), (120,'F','TUBO TFL.10 100 800',3,null,null,0,1), (121,'P','306472',2,null,null,0,1);

create temp table novo (id bigint) on commit drop;
insert into novo select public.criar_orcamento(null);
update public.orcamentos o set cliente_nome = 'CONSORCIO SES/NOVO GAMA', cliente_documento = '62.321.833/0001-01',
       entrega_cidade = 'NOVO GAMA', entrega_uf = 'GO', entrega_local = 'OBRA NOVO GAMA - SANEAGO',
       obra = 'RC-02/2026 - SANEAGO NOVO GAMA (EL SHADDAY REPRESENTAÇÕES)'
  from novo n where o.id = n.id;

insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega, desconto, custo_jte)
select n.id, s.ord, x.origem, x.marca, x.codigo, x.produto_id,
       x.descricao || case when s.kits > 0 then ' C/ JTE' else '' end,
       case when x.descricao ~ '^(TOCO|TUBO)' then 'FF' else 'FFD' end,
       'ÁGUA', x.unidade, s.qtd, round(x.custo * s.fator, 4), x.ipi, 1, 0, x.entrega, 0,
       case when s.kits > 0 then (select k.preco_com_ipi * s.kits from public.precos_vigentes k
                                   where k.marca = 'PAM' and k.modalidade = 'CIF' and k.codigo = s.kit) end
  from spec s cross join novo n
  cross join lateral (
    select 'ESTOQUE' origem, null::text marca, p.codigo, p.id produto_id, coalesce(s.nome, e.descricao) descricao, e.unidade,
           e.valor_unitario custo, coalesce(p.aliquota_ipi, 0) ipi, case when e.saldo >= s.qtd then 'IMEDIATO' else '15' end entrega
      from public.produtos p join public.estoque_valorizado e on e.id = p.id
     where s.tipo = 'E' and p.codigo = s.chave and p.excluido_em is null
    union all
    select 'TABELA', v.marca, v.codigo, null, coalesce(s.nome, v.descricao), case when v.unidade = 'M' then 'M' else 'UN' end,
           v.preco_com_ipi, coalesce(v.ipi, 0.0325), '15'
      from public.precos_vigentes v
     where s.tipo in ('P','A') and v.codigo = s.chave
       and v.marca = case when s.tipo = 'A' then 'ANGOLINI' else 'PAM' end and (s.tipo = 'A' or v.modalidade = 'CIF')
    union all
    select 'FABRICADO', 'MT', null, null, s.chave, f.unidade, f.custo, 0.0325, '15' from fab f where s.tipo = 'F' and f.chave = s.chave
  ) x;

select o.id, o.numero from public.orcamentos o join novo n on n.id = o.id;
commit;
