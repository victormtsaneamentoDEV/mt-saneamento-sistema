-- JÁ APLICADO em 09/12/2026: orçamento id 546 (nº 13), 92 itens, total R$ 9.417.727, vendedor Victor. Não rodar de novo.
-- COT-HM-05 — Construtora Brasil Infraestrutura, Adutora Jacarepaguá DN 1000 (Rio de Janeiro/RJ), famílias F01, F02,
-- F03, F08 e F14. Victor, 09/12/2026: "faça essa proposta com os itens que a gente [trabalha]". Sem CNPJ (o PDF não veio):
-- orçamento só com o nome; contribuinte não informado (sem DIFAL até confirmar). Margem padrão 60%, CIF Rio de Janeiro,
-- validade 60 dias (mínimo do cliente), mesma sequência da planilha (itens que não cotamos ficam de fora).
-- Fontes: E = estoque; P = tabela PAM CIF (pintada); A = Angolini c/ IPI (água), com o nome padrão da PAM;
-- F = fabricado sobre TK9JGSAZ (DN 200–700; cilíndrico = ponta-ponta sem flange); G = Angolini por metro (DN 900+,
-- configuração tubos_angolini); V = avulso. JTE: custo_jte = kit PAM KIT_JTE do DN × bolsas (curva/luva/tê 2, extremidade 1).
-- Conexões > DN 300 sem item na Angolini (luva JGS 1000, extremidade 1000, reduções FF 1000×900 e 1200×1000, tê JGSF
-- 700 e 1000×600, tê FFF 600×100) = PAM. Flange cego, JDTA, válvulas e tocos = PAM.
-- Fora: tubos com aba DN 1000 (sem custo de aba na Angolini), tampão 3 seções 900×1500, parafusos M27×130, M30, M33 e
-- M36 (não temos), atuadores elétricos (válvula cotada com cabeçote, sem atuador).
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);

create temp table fab on commit drop as
select d.chave, round(((t.preco_com_ipi * d.mm / 1000.0) + coalesce(f.preco_com_ipi + round(3.14 * d.dn * 0.285, 4), 0) * d.fl + d.adic) * 1.05, 4) custo
from (values ('TUBO TFP.10 200 1000', 200, 1000, 1, 50),
             ('TUBO TCL 1000 1000', 1000, 1000, 0, 0), ('TUBO TCL 1000 3050', 1000, 3050, 0, 0),
             ('TUBO TCL 500 1000', 500, 1000, 0, 0), ('TUBO TCL 500 4150', 500, 4150, 0, 0),
             ('TUBO TCL 600 1000', 600, 1000, 0, 0), ('TUBO TCL 700 1500', 700, 1500, 0, 0),
             ('TUBO TFP.10 600 1000', 600, 1000, 1, 50), ('TUBO TFP.10 600 2300', 600, 2300, 1, 50),
             ('TUBO TFP.10 500 1400', 500, 1400, 1, 50), ('TUBO TFP.10 500 1800', 500, 1800, 1, 50),
             ('TUBO TFP.10 500 4000', 500, 4000, 1, 50), ('TUBO TFP.10 600 1650', 600, 1650, 1, 50),
             ('TUBO TFP.10 600 2150', 600, 2150, 1, 50), ('TUBO TFP.10 700 1000', 700, 1000, 1, 50),
             ('TUBO TFP.10 700 1500', 700, 1500, 1, 50), ('TUBO TFP.10 700 4900', 700, 4900, 1, 50),
             ('TUBO TFL.10 500 2550', 500, 2550, 2, 0)
     ) d(chave, dn, mm, fl, adic)
join public.precos_vigentes t on t.marca = 'PAM' and t.modalidade = 'CIF'
 and t.descricao = 'TUBO TK9JGSAZ ' || d.dn || case when d.dn >= 700 then ' 7000' else ' 6000' end
left join public.precos_vigentes f on d.fl > 0 and f.marca = 'PAM' and f.modalidade = 'CIF' and f.descricao = 'FLANGE-AVULSO FA.10_SP ' || d.dn
union all
select d.chave, round((c.valor -> d.dn ->> 'metro')::numeric * d.m + (c.valor -> d.dn ->> (d.t || 'Flanges'))::numeric
             + (c.valor -> d.dn ->> (d.t || 'Usinagem'))::numeric * 1.3, 4)
  from (values ('TUBO TFP.10 1000 1000', '1000', 1.0, 'pf'), ('TUBO TFP.10 1000 1500', '1000', 1.5, 'pf'),
               ('TUBO TFP.10 1000 2000', '1000', 2.0, 'pf'), ('TUBO TFP.10 1200 1000', '1200', 1.0, 'pf'),
               ('TUBO TFL.10 1200 1000', '1200', 1.0, 'ff'), ('TUBO TFL.10 900 500', '900', 0.5, 'ff')) d(chave, dn, m, t)
  cross join public.configuracoes c where c.chave = 'tubos_angolini';

-- (ordem, tipo, chave, qtd, nome, kit JTE, kits por peça)
create temp table spec (ord int, tipo text, chave text, qtd numeric, nome text, kit text, kits int) on commit drop;
insert into spec values
 -- F01
 (1,'P','306055',11,null,null,0),
 (2,'P','311880',10,null,null,0),
 (3,'F','TUBO TFP.10 200 1000',11,null,null,0),
 (4,'P','E341633-02',9,null,null,0),
 -- F02
 (5,'A','39.18',22,'CURVA-BOL C11JGS 1000','E340234-01',2),
 (6,'A','37.19',29,'CURVA-BOL C22JGS 1000','E340234-01',2),
 (7,'A','32.18',2,'CURVA-BOL C45JGS 1000','E340234-01',2),
 (8,'A','32.14',1,'CURVA-BOL C45JGS 600','E338068-01',2),
 (9,'A','32.18',30,'CURVA-BOL C45JGS 1000','E340234-01',2),
 (10,'P','E304674-02',4,null,'E340234-01',1),
 (11,'P','306461',2,null,null,0),
 (12,'P','E305342-02',12,null,null,0),
 (13,'P','E305342-02',1,null,'E340234-01',2),
 (14,'P','E305342-02',2,null,'E340234-01',2),
 (15,'A','81.18',5,'LUVA-DE-CORRER LCRJM 1000 574',null,0),
 (16,'A','81.19',4,'LUVA-DE-CORRER LCRJM 1200 662',null,0),
 (17,'A','81.13',5,'LUVA-DE-CORRER LCRJM 500',null,0),
 (18,'A','81.14',4,'LUVA-DE-CORRER LCRJM 600 386',null,0),
 (19,'A','81.15',1,'LUVA-DE-CORRER LCRJM 700 523',null,0),
 (20,'A','109.41',1,'REDUÇÃO-FLS RFF.10 600 500',null,0),
 (21,'P','311273',1,null,null,0),
 (22,'P','311296',4,null,null,0),
 (23,'A','105.71',1,'REDUÇÃO-PTA-BOL RPBJGS 600 500',null,0),
 (24,'P','311844',2,null,null,0),
 (25,'P','311928',3,null,null,0),
 (26,'P','311936',2,null,null,0),
 (27,'P','311944',2,null,null,0),
 (28,'F','TUBO TCL 1000 1000',1,null,null,0),
 (29,'F','TUBO TCL 1000 3050',1,null,null,0),
 (30,'F','TUBO TCL 500 1000',3,null,null,0),
 (31,'F','TUBO TCL 500 4150',1,null,null,0),
 (32,'F','TUBO TCL 600 1000',3,null,null,0),
 (33,'F','TUBO TCL 700 1500',1,null,null,0),
 (34,'G','TUBO TFP.10 1000 1000',1,null,null,0),
 (35,'G','TUBO TFP.10 1000 1500',1,null,null,0),
 (36,'F','TUBO TFP.10 600 1000',1,null,null,0),
 (37,'F','TUBO TFP.10 600 2300',1,null,null,0),
 (38,'G','TUBO TFP.10 1000 1000',4,null,null,0),
 (39,'G','TUBO TFP.10 1000 2000',1,null,null,0),
 (40,'G','TUBO TFP.10 1200 1000',4,null,null,0),
 (41,'F','TUBO TFP.10 500 1400',1,null,null,0),
 (42,'F','TUBO TFP.10 500 1800',3,null,null,0),
 (43,'F','TUBO TFP.10 500 4000',1,null,null,0),
 (44,'F','TUBO TFP.10 600 1650',1,null,null,0),
 (45,'F','TUBO TFP.10 600 2150',2,null,null,0),
 (46,'F','TUBO TFP.10 700 1000',1,null,null,0),
 (47,'F','TUBO TFP.10 700 1500',2,null,null,0),
 (48,'F','TUBO TFP.10 700 4900',1,null,null,0),
 (49,'G','TUBO TFL.10 1200 1000',1,null,null,0),
 (50,'F','TUBO TFL.10 500 2550',1,null,null,0),
 (51,'G','TUBO TFL.10 900 500',1,null,null,0),
 (52,'P','E343991-02',14,null,null,0),
 (53,'P','E305714-01',1,null,null,0),
 (54,'P','E305606-01',2,null,'E340234-01',2),
 (55,'A','125.61',2,'TÊ-BOL TJGS 500 500',null,0),
 (56,'A','125.73',2,'TÊ-BOL TJGS 600 600',null,0),
 (57,'A','127.75',19,'TÊ-BOL-FL TJGSF.10 1000 200','E340234-01',2),
 (58,'A','129.998',1,'TÊ-FLS TFF.10 1000 200',null,0),
 (59,'P','312344',1,null,null,0),
 -- F03
 (60,'P','312877',2,null,null,0),
 (61,'P','312878',1,null,null,0),
 (62,'P','335962',3,null,null,0),
 (63,'P','335963',2,null,null,0),
 (64,'P','312874',2,null,null,0),
 (65,'P','312876',1,null,null,0),
 (66,'P','348134',1,null,null,0),
 (67,'P','348136',1,null,null,0),
 (68,'P','348127',2,null,null,0),
 (69,'P','333081',1,null,null,0),
 (70,'P','348134',1,null,null,0),
 (71,'P','347270',2,null,null,0),
 (72,'P','338175',1,null,null,0),
 (73,'P','338467',1,null,null,0),
 (74,'P','343254',1,null,null,0),
 (75,'P','E338351-01',11,null,null,0),
 (76,'P','E338349-02',1,null,null,0),
 (77,'P','E338351-02',11,null,null,0),
 -- F08
 (78,'E','300781',14,null,null,0),
 (79,'E','338377',7,null,null,0),
 (80,'V','TAMPÃO ART DN 800 CL D400',16,null,null,0),
 -- F14
 (81,'E','dea87872',3,null,null,0),
 (82,'E','3b2008fb',20,null,null,0),
 (83,'E','d687c243',8,null,null,0),
 (84,'E','3fcc109d',65,null,null,0),
 (85,'E','13b1e271',13,null,null,0),
 (86,'E','f6cdece7',10,null,null,0),
 (87,'E','017b9ea7',8,null,null,0),
 (88,'E','bb8745d5',4,null,null,0),
 (89,'E','fc5eb8e7',24,null,null,0),
 (90,'E','2544fc23',520,null,null,0),
 (91,'E','87b73bb3',260,null,null,0),
 (92,'E','66b53a48',200,null,null,0);

create temp table novo (id bigint) on commit drop;
insert into novo select public.criar_orcamento(null);
update public.orcamentos o set cliente_nome = 'CONSTRUTORA BRASIL INFRAESTRUTURA', entrega_cidade = 'RIO DE JANEIRO', entrega_uf = 'RJ',
       entrega_local = 'JACAREPAGUÁ - CANTEIRO A DEFINIR', obra = 'COT-HM-05 - ADUTORA JACAREPAGUÁ DN 1000', validade_dias = 60
  from novo n where o.id = n.id;

insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega, desconto, custo_jte)
select n.id, s.ord, x.origem, x.marca, x.codigo, x.produto_id,
       x.descricao || case when s.kits > 0 then ' C/ JTE' else '' end,
       case when x.descricao ~ '^(TOCO|TUBO)' then 'FF' when x.descricao ~ '^PARAFUSO' then 'AÇO'
            when x.descricao ~ '^(ANEL|ARRUELA)' then 'BOR' else 'FFD' end,
       'ÁGUA', x.unidade, s.qtd, x.custo, x.ipi, 1, 0, x.entrega, 0,
       case when s.kits > 0 then (select k.preco_com_ipi * s.kits from public.precos_vigentes k
                                   where k.marca = 'PAM' and k.modalidade = 'CIF' and k.codigo = s.kit) end
  from spec s cross join novo n
  cross join lateral (
    select 'ESTOQUE' origem, null::text marca, p.codigo, p.id produto_id, coalesce(s.nome, e.descricao) descricao, e.unidade,
           e.valor_unitario custo, case when e.descricao ~ '^(TAMP|ANEL)' then 0 when e.descricao ~ '^PARAFUSO' then 0.065 else coalesce(p.aliquota_ipi, 0.0325) end ipi,
           case when e.saldo >= s.qtd then 'IMEDIATO' else '15' end entrega
      from public.produtos p join public.estoque_valorizado e on e.id = p.id
     where s.tipo = 'E' and p.codigo = s.chave and p.excluido_em is null
    union all
    select 'TABELA', v.marca, v.codigo, null, coalesce(s.nome, v.descricao), case when v.unidade = 'M' then 'M' else 'UN' end,
           v.preco_com_ipi, coalesce(v.ipi, 0.0325), '15'
      from public.precos_vigentes v
     where s.tipo in ('P','A') and v.codigo = s.chave
       and v.marca = case when s.tipo = 'A' then 'ANGOLINI' else 'PAM' end and (s.tipo = 'A' or v.modalidade = 'CIF')
    union all
    select 'FABRICADO', 'MT', null, null, s.chave, 'UN', f.custo, 0.0325, '15' from fab f where s.tipo = 'F' and f.chave = s.chave
    union all
    select 'AVULSO', 'ANGOLINI', null, null, s.chave, 'UN', f.custo, 0, '30' from fab f where s.tipo = 'G' and f.chave = s.chave
    union all
    select 'AVULSO', null, null, null, s.chave, 'UN', 2000, 0, '30' where s.tipo = 'V'
  ) x;

commit;

-- JÁ APLICADO em 10/12/2026 (Victor: tubo Angolini acima de DN 700 = coluna I "PREÇO (R$) C/IPI" da planilha, não mais a
-- coluna E; "altere apenas nessa última proposta da Brasil Infra"): os 7 tubos Angolini por metro do nº 13 (itens 34, 35,
-- 38, 39, 40, 49 e 51) passaram a custo × 1,0325 com IPI 3,25%, na margem atual do orçamento (75%, mudada pelo Victor em
-- 09/12 às 20:22). Total: R$ 10.069.004 → R$ 10.088.184.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
select set_config('mt.aplicar_margem','1',true);
update public.orcamento_itens set custo_com_ipi = round(custo_com_ipi * 1.0325, 4), aliquota_ipi = 0.0325
 where orcamento_id = 546 and origem = 'AVULSO' and marca = 'ANGOLINI' and descricao ~ '^TUBO' and aliquota_ipi = 0;
commit;
