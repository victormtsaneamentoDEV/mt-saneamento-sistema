-- JÁ APLICADO em 07/12/2026 (orçamento id 521, nº 7; cliente id 3468). Não rodar de novo.
-- Orçamento CONSORCIO DESENVOLVIMENTO SUSTENTAVEL INTEGRA (CNPJ 58.750.016/0001-00, IE 152.143.587.110 → contribuinte),
-- obra EEE MARIA FRANCISCA, entrega em Ferraz de Vasconcelos/SP (fora de MT: ICMS 3,6%; contribuinte: sem DIFAL).
-- Requisição da aba CONEXÕES; tudo ESGOTO; só o que a MT trabalha. Vendedor Victor. Cliente novo cadastrado aqui
-- (contato/e-mail lançados à parte, não ficam no repositório).
-- Fontes: E = estoque; S = estoque SP com custo da versão PINTADA da PAM (chave 'estoque:pintada'); P = tabela PAM CIF;
-- A = Angolini (sem IPI); F = tubo fabricado sobre TUBINTK9 (esgoto):
-- (tubo R$/m × L + (FA PAM + solda 3,14·DN·0,285) × flanges + adicional) × 1,05 — packages/regras/src/tubos.ts.
-- Suposições: retenção "fechamento rápido" = VRPUS; tubo FF DN 80 22,5 m = 4 × 5,625 m; "abas" = 1 aba; flange cego
-- DN 80 pedido em aço carbono vai em ferro fundido; acessórios aço carbono (itens 81 e 85) = kit PAM KITACESSFLANGE ABF.
-- Fora: stub ends/tubos/curvas PEAD, PVC, válvula guilhotina, cesto, motobomba, medidor de vazão, suportes inox/aço,
-- acessórios inox 304, adaptador PEAD, tubo de concreto, tampão Ø900.
begin;
insert into public.clientes (documento, razao_social, ie, endereco, bairro, cidade, uf, cep, criado_por)
select '58750016000100', 'CONSORCIO DESENVOLVIMENTO SUSTENTAVEL INTEGRA', '152143587110', 'RUA DAS ROSAS, 74, CONJ. A',
       'MIRANDÓPOLIS', 'SÃO PAULO', 'SP', '04048000', 'e7c76f8e-9885-429a-bd17-a3761c36b594'
where not exists (select 1 from public.clientes where documento = '58750016000100' and excluido_em is null);

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);

create temp table fab on commit drop as
select d.chave, round(((t.preco_com_ipi * d.mm / 1000.0) + (f.preco_com_ipi + round(3.14 * d.dn * 0.285, 4)) * d.fl + d.adic) * 1.05, 4) custo
from (values ('TUBO TFPAV.10 400 700', 400, 700, 2, 0), ('TUBO TFL.10 250 5800', 250, 5800, 2, 0),
             ('TUBO TFP.10 250 4500', 250, 4500, 1, 50), ('TUBO TFLAV.10 400 1800', 400, 1800, 3, 0),
             ('TUBO TFL.10 200 5800', 200, 5800, 2, 0), ('TUBO TFL.10 200 5700', 200, 5700, 2, 0),
             ('TUBO TFLAV.10 200 2050', 200, 2050, 3, 0), ('TUBO TFL.10 200 400', 200, 400, 2, 0),
             ('TUBO TFL.10 200 100', 200, 100, 2, 0), ('TUBO TFLAV.10/16 100 3350', 100, 3350, 3, 0),
             ('TUBO TFLAV.10 200 900', 200, 900, 3, 0), ('TUBO TFL.10/16 80 5625', 80, 5625, 2, 0),
             ('TUBO TFL.10 200 150', 200, 150, 2, 0), ('TUBO TFL.10 200 2000', 200, 2000, 2, 0),
             ('TUBO TFL.10 200 600', 200, 600, 2, 0)) d(chave, dn, mm, fl, adic)
join public.precos_vigentes t on t.marca = 'PAM' and t.modalidade = 'CIF' and t.descricao = 'TUBO TUBINTK9 ' || d.dn || ' 6000'
join public.precos_vigentes f on f.marca = 'PAM' and f.modalidade = 'CIF'
 and f.descricao = case when d.dn = 80 then 'FLANGE-AVULSO FA.10/16/25/40_SP 80'
                        when d.dn <= 150 then 'FLANGE-AVULSO FA.10/16_SP ' || d.dn else 'FLANGE-AVULSO FA.10_SP ' || d.dn end;

-- (ordem, tipo, chave, qtd) — comentário = nº do item na requisição do cliente
create temp table spec (ord int, tipo text, chave text, qtd numeric) on commit drop;
insert into spec values
 (1,'E','337785',1),                          -- 20 flange sobreposto 400
 (2,'F','TUBO TFPAV.10 400 700',1),           -- 21
 (3,'E','312304',1),                          -- 22 tê 400 (Angolini)
 (4,'A','109.36',1),                          -- 23 redução 400×250
 (5,'F','TUBO TFL.10 250 5800',1),            -- 24
 (6,'F','TUBO TFP.10 250 4500',1),            -- 25
 (7,'F','TUBO TFLAV.10 400 1800',1),          -- 26
 (8,'E','337785',1),                          -- 27
 (9,'E','311294',2),                          -- 31
 (10,'F','TUBO TFL.10 200 5800',2),           -- 32
 (11,'F','TUBO TFL.10 200 5700',2),           -- 33
 (12,'E','334192',3),                         -- 34
 (13,'F','TUBO TFLAV.10 200 2050',2),         -- 35
 (14,'E','344278',2),                         -- 36 retenção = VRPUS
 (15,'E','335958',2),                         -- 37
 (16,'F','TUBO TFL.10 200 400',2),            -- 38
 (17,'E','338351',2),                         -- 39
 (18,'E','312222',2),                         -- 40
 (19,'F','TUBO TFL.10 200 100',1),            -- 41
 (20,'E','333976',1),                         -- 42
 (21,'F','TUBO TFLAV.10/16 100 3350',1),      -- 43
 (22,'E','335956',1),                         -- 44
 (23,'E','338349',1),                         -- 45
 (24,'S','318693:312218',1),                  -- 46
 (25,'S','318720:306479',1),                  -- 47
 (26,'S','342066:312214',1),                  -- 48
 (27,'E','338347',1),                         -- 49
 (28,'E','313278',1),                         -- 50
 (29,'F','TUBO TFLAV.10 200 900',1),          -- 52
 (30,'E','337772',1),                         -- 53
 (31,'E','338368',2),                         -- 62 tampão 600 D400
 (32,'F','TUBO TFL.10/16 80 5625',4),         -- 74 (22,5 m)
 (33,'S','341515:335379',4),                  -- 76
 (34,'S','318719:306468',3),                  -- 77
 (35,'F','TUBO TFL.10 200 150',1),            -- 79
 (36,'E','334192',4),                         -- 80
 (37,'P','E300472-02',12),                    -- 81
 (38,'F','TUBO TFL.10 200 5800',3),           -- 82
 (39,'F','TUBO TFL.10 200 2000',1),           -- 83
 (40,'S','342066:312214',1),                  -- 84
 (41,'P','E300464-02',2),                     -- 85
 (42,'E','338347',1),                         -- 86
 (43,'E','313278',1),                         -- 87
 (44,'F','TUBO TFL.10 200 600',1);            -- 88

create temp table novo on commit drop as
select public.criar_orcamento((select id from public.clientes where documento = '58750016000100' and excluido_em is null)) id;
update public.orcamentos set obra = 'EEE MARIA FRANCISCA (ESGOTO)', cliente_contribuinte = true,
       entrega_endereco = 'AV. TANCREDO DE ALMEIDA NEVES, 2840 - JARDIM NOSSA SRA. DO CAMINHO - CEP 08530-460',
       entrega_cidade = 'FERRAZ DE VASCONCELOS', entrega_uf = 'SP'
 where id = (select id from novo);

insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega, desconto)
select (select id from novo), s.ord, x.origem, x.marca, x.codigo, x.produto_id, x.descricao,
       case when x.descricao ~ '^ANEL' then 'BOR' when x.descricao ~ '^(PARAFUSO|KIT-ACESS)' then 'AÇO'
            when x.descricao ~ '^(TOCO|TUBO TF)' then 'FF' else 'FFD' end,
       'ESGOTO', x.unidade, s.qtd, x.custo, x.ipi, 1, 0, x.entrega, 0
  from spec s
  cross join lateral (
    select 'ESTOQUE' origem, null::text marca, p.codigo, p.id produto_id, e.descricao, e.unidade,
           coalesce(pt.preco_com_ipi, e.valor_unitario) custo,
           case when pt.codigo is not null then 0.0325 else coalesce(p.aliquota_ipi, 0.0325) end ipi,
           case when e.saldo >= s.qtd then 'IMEDIATO' else '15' end entrega
      from public.produtos p join public.estoque_valorizado e on e.id = p.id
      left join public.precos_vigentes pt on s.tipo = 'S' and pt.marca = 'PAM' and pt.modalidade = 'CIF'
                                         and pt.codigo = split_part(s.chave, ':', 2)
     where s.tipo in ('E','S') and p.codigo = split_part(s.chave, ':', 1) and p.excluido_em is null
    union all
    select 'TABELA', v.marca, v.codigo, null, v.descricao, case when v.unidade = 'M' then 'M' else 'UN' end,
           case when v.marca = 'ANGOLINI' then v.preco_sem_ipi else v.preco_com_ipi end,
           case when v.marca = 'ANGOLINI' then 0 else coalesce(v.ipi, 0.0325) end, '15'
      from public.precos_vigentes v
     where s.tipo in ('P','A') and v.codigo = s.chave
       and v.marca = case when s.tipo = 'A' then 'ANGOLINI' else 'PAM' end and (s.tipo = 'A' or v.modalidade = 'CIF')
    union all
    select 'FABRICADO', 'MT', null, null, s.chave, 'UN', f.custo, 0.0325, '15' from fab f where s.tipo = 'F' and f.chave = s.chave
  ) x;

select json_build_object('orcamento', (select row_to_json(o) from (select id, numero, versao, obra, cliente_nome, entrega_uf, cliente_contribuinte, margem_por_grupo from public.orcamentos where id = (select id from novo)) o),
  'itens_spec', (select count(*) from spec), 'itens', (select count(*) from public.orcamento_itens where orcamento_id = (select id from novo)),
  'total', (select sum(quantidade * preco_com_ipi) from public.orcamento_itens where orcamento_id = (select id from novo)),
  'custo', (select sum(quantidade * custo_com_ipi) from public.orcamento_itens where orcamento_id = (select id from novo))) r;
commit;

-- 07/12/2026 (Victor: "essa tampa td5 a gente tem"): item 61 da requisição entra do estoque (TAMPÃO T5 (TD5) PAM DN 100),
-- na posição 31 (antes do tampão 600). JÁ APLICADO.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
update public.orcamento_itens set ordem = ordem + 1 where orcamento_id = 521 and ordem >= 31;
insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega, desconto)
select 521, 31, 'ESTOQUE', null, p.codigo, p.id, e.descricao, 'FFD', 'ESGOTO', e.unidade, 1, e.valor_unitario,
       coalesce(p.aliquota_ipi, 0.0325), 1, 0, case when e.saldo >= 1 then 'IMEDIATO' else '15' end, 0
  from public.produtos p join public.estoque_valorizado e on e.id = p.id where p.codigo = '300781' and p.excluido_em is null;
commit;

-- 07/12/2026 (Victor: "tira o IPI do tampão"): tampão TD5 sem IPI (regra: tampões sem IPI na compra e na venda).
-- Produto 300781 fica com aliquota_ipi 0; no orçamento 521 o custo vai sem IPI (119,64 da PAM) e a margem do grupo é
-- reaplicada (R$ 198 → R$ 186). JÁ APLICADO.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
update public.produtos set aliquota_ipi = 0 where codigo = '300781' and excluido_em is null;
select set_config('mt.aplicar_margem','1',true);
update public.orcamento_itens set aliquota_ipi = 0, custo_com_ipi = 119.64 where orcamento_id = 521 and codigo_fornecedor = '300781';
commit;

-- 07/12/2026, conferência com a planilha BASE 2026 (Victor): ventosas dos itens 50 e 87 → VTF nylon A.R.I. de ESGOTO DN 50
-- (estoque, R$ 2.008,95 = BASE); gaveta DN 50 c/ cabeçote (item 86) → PAM R23FC_GTW 50; as R23 GTW do estoque são R23FN
-- (sem acionamento) → volante DN 100/150 e DN 50 do estoque junto das gavetas com volante (itens 45 e 49). JÁ APLICADO.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
select set_config('mt.aplicar_margem','1',true);
-- ventosas (itens 50 e 87): esgoto → VTF nylon A.R.I. de esgoto DN 50 (estoque)
update public.orcamento_itens i set produto_id = p.id, codigo_fornecedor = p.codigo, descricao = e.descricao, custo_com_ipi = e.valor_unitario,
       aliquota_ipi = 0, entrega = case when e.saldo >= 2 then 'IMEDIATO' else '15' end
  from public.produtos p join public.estoque_valorizado e on e.id = p.id
 where i.orcamento_id = 521 and i.codigo_fornecedor = '313278' and p.codigo = '18abfb3a' and p.excluido_em is null;
-- gaveta DN 50 c/ cabeçote (item 86): R23FC GTW da PAM
update public.orcamento_itens i set origem = 'TABELA', marca = 'PAM', produto_id = null, codigo_fornecedor = v.codigo, descricao = v.descricao,
       custo_com_ipi = v.preco_com_ipi, aliquota_ipi = 0, entrega = '15'
  from public.precos_vigentes v
 where i.orcamento_id = 521 and i.ordem = 43 and i.codigo_fornecedor = '338347' and v.marca = 'PAM' and v.modalidade = 'CIF' and v.codigo = 'E338347-01';
-- volantes das gavetas com volante (R23FN = sem acionamento): DN 100 (item 45) e DN 50 (item 49), do estoque
update public.orcamento_itens set ordem = ordem * 10 where orcamento_id = 521;
insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega, desconto)
select 521, x.ord, 'ESTOQUE', null, p.codigo, p.id, e.descricao, 'FFD', 'ESGOTO', e.unidade, 1, e.valor_unitario,
       coalesce(p.aliquota_ipi, 0.0325), 1, 0, case when e.saldo >= 1 then 'IMEDIATO' else '15' end, 0
  from (values (235, '337089'), (275, '337087')) x(ord, cod)
  join public.produtos p on p.codigo = x.cod and p.excluido_em is null join public.estoque_valorizado e on e.id = p.id;
update public.orcamento_itens i set ordem = r.n
  from (select id, row_number() over (order by ordem) n from public.orcamento_itens where orcamento_id = 521) r where i.id = r.id;

commit;

-- 07/12/2026 (Victor: "cadastra o volante 200 e troca pelo parafuso do estoque e usa esse modelo da base"): produto
-- VOLANTE-200 (custo BASE R$ 83,61, sem saldo); retenção = fechamento rápido Angolini da BASE; kits PAM → parafusos. JÁ APLICADO.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
-- volante DN 200 (não existia; custo da BASE 2026, aba BALANÇO: R$ 83,61), sem saldo
insert into public.produtos (codigo, descricao, unidade, categoria_id, tipo, modelo, medida, dn, aliquota_ipi)
select 'VOLANTE-200', 'VOLANTE DN 200', 'UN', 43, 'VOLANTE', 'VOLANTE', '200', 200, 0
where not exists (select 1 from public.produtos where codigo = 'VOLANTE-200' and excluido_em is null);
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte)
select id, null, 83.61, 'Planilha BASE 2026 (aba BALANÇO) — Victor 07/12/2026' from public.produtos where codigo = 'VOLANTE-200' and excluido_em is null;
select set_config('mt.aplicar_margem','1',true);
-- retenção fechamento rápido DN 200 (item 36): modelo da BASE (Angolini, aba VALVULAS) R$ 3.961,85, sem IPI
update public.orcamento_itens set origem = 'TABELA', marca = 'ANGOLINI', codigo_fornecedor = null, produto_id = null,
       descricao = 'VÁLVULA RETENÇÃO FECHAMENTO RÁPIDO FF10 DN 200', custo_com_ipi = 3961.85, aliquota_ipi = 0, entrega = '15'
 where orcamento_id = 521 and codigo_fornecedor = '344278';
-- kits PAM → parafusos do estoque: DN 200 PN 10 = 8 × 20/90 por junta (12 juntas); DN 50 = 4 × 16/80 (2 juntas)
update public.orcamento_itens i set origem = 'ESTOQUE', marca = null, codigo_fornecedor = p.codigo, produto_id = p.id, descricao = e.descricao,
       unidade = e.unidade, quantidade = x.qtd, custo_com_ipi = e.valor_unitario, aliquota_ipi = coalesce(p.aliquota_ipi, 0.065), material = 'AÇO',
       entrega = case when e.saldo >= x.qtd then 'IMEDIATO' else '15' end
  from (values ('E300472-02', '2544fc23', 96), ('E300464-02', 'fc5eb8e7', 8)) x(kit, cod, qtd)
  join public.produtos p on p.codigo = x.cod and p.excluido_em is null join public.estoque_valorizado e on e.id = p.id
 where i.orcamento_id = 521 and i.codigo_fornecedor = x.kit;
-- volante DN 200 junto das 2 gavetas DN 200 (item 39)
update public.orcamento_itens set ordem = ordem * 10 where orcamento_id = 521;
insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega, desconto)
select 521, (select ordem + 5 from public.orcamento_itens where orcamento_id = 521 and codigo_fornecedor = '338351'),
       'ESTOQUE', null, p.codigo, p.id, e.descricao, 'FFD', 'ESGOTO', 'UN', 2, e.valor_unitario, 0, 1, 0, '15', 0
  from public.produtos p join public.estoque_valorizado e on e.id = p.id where p.codigo = 'VOLANTE-200' and p.excluido_em is null;
update public.orcamento_itens i set ordem = r.n
  from (select id, row_number() over (order by ordem) n from public.orcamento_itens where orcamento_id = 521) r where i.id = r.id;
commit;

-- 07/12/2026 (Victor: "incluir o 90 e 93"): ULTRA PEAD DN 200 X 225 (adaptador PEAD) e produto novo TAMPAO-900
-- (custo BASE R$ 800, sem IPI, sem saldo). JÁ APLICADO.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
-- tampão DN 900 classe D400 (não existia; custo da BASE 2026, aba BALANÇO: R$ 800), sem IPI, sem saldo
insert into public.produtos (codigo, descricao, unidade, categoria_id, tipo, modelo, medida, dn, aliquota_ipi)
select 'TAMPAO-900', 'TAMPÃO DN 900 CL D400', 'UN', 144, 'TAMPÃO', 'TAMPÃO', '900', 900, 0
where not exists (select 1 from public.produtos where codigo = 'TAMPAO-900' and excluido_em is null);
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte)
select id, null, 800, 'Planilha BASE 2026 (aba BALANÇO) — Victor 07/12/2026' from public.produtos where codigo = 'TAMPAO-900' and excluido_em is null;
-- item 90: adaptador PEAD Ø225 p/ FoFo Ø200 = ULTRA PEAD DN 200 X 225 (2 cj); item 93: tampão Ø900 (1)
insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega, desconto)
select 521, (select max(ordem) from public.orcamento_itens where orcamento_id = 521) + x.n, 'ESTOQUE', null, p.codigo, p.id, e.descricao,
       'FFD', 'ESGOTO', 'UN', x.qtd, e.valor_unitario, coalesce(p.aliquota_ipi, 0.0325), 1, 0,
       case when e.saldo >= x.qtd then 'IMEDIATO' else '15' end, 0
  from (values (1, '351717', 2), (2, 'TAMPAO-900', 1)) x(n, cod, qtd)
  join public.produtos p on p.codigo = x.cod and p.excluido_em is null join public.estoque_valorizado e on e.id = p.id;
commit;

-- 07/12/2026 (Victor: "deixe só no orçamento os materiais de ferro fundido"): saem os parafusos de aço; ventosas A.R.I.
-- (nylon) voltam para a VTF DN 50 de ferro fundido; ULTRA PEAD (corpo ferro dúctil) fica. JÁ APLICADO.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
select set_config('mt.aplicar_margem','1',true);
-- só ferro fundido: sai o parafuso de aço (itens 81 e 85)
delete from public.orcamento_itens where orcamento_id = 521 and material = 'AÇO' and descricao ~ '^PARAFUSO';
-- ventosas A.R.I. (nylon) → VENTOSA VTF DN 50 de ferro fundido (estoque, Angolini)
update public.orcamento_itens i set produto_id = p.id, codigo_fornecedor = p.codigo, descricao = e.descricao, custo_com_ipi = e.valor_unitario,
       aliquota_ipi = 0, entrega = case when e.saldo >= 2 then 'IMEDIATO' else '15' end
  from public.produtos p join public.estoque_valorizado e on e.id = p.id
 where i.orcamento_id = 521 and i.codigo_fornecedor = '18abfb3a' and p.codigo = '313278' and p.excluido_em is null;
update public.orcamento_itens i set ordem = r.n
  from (select id, row_number() over (order by ordem) n from public.orcamento_itens where orcamento_id = 521) r where i.id = r.id;
commit;

-- Ajuste (Victor, 07/12/2026): nomes no padrão PAM; gaveta com volante = R23FV_GTW da PAM numa linha só (sai o volante
-- separado); item 14 = 'VAL-RET VRPUS35_NBR_R09.10 200' (custo segue o da BASE); tampão DN 900 custo R$ 1.300 e venda R$ 3.600.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
select set_config('mt.aplicar_margem','1',true);
-- gavetas com volante: a PAM vende a R23FV_GTW (com volante) numa peça só → uma linha, custo da PAM; saem as linhas de volante
update public.orcamento_itens i set descricao = v.descricao, custo_com_ipi = v.preco_com_ipi,
       entrega = case when x.fn = '338351' then '15' else i.entrega end
  from (values ('338351', 'E338351-02'), ('338349', 'E338349-02'), ('338347', 'E338347-02')) x(fn, fv)
  join public.precos_vigentes v on v.marca = 'PAM' and v.modalidade = 'CIF' and v.codigo = x.fv
 where i.orcamento_id = 521 and i.codigo_fornecedor = x.fn;
delete from public.orcamento_itens where orcamento_id = 521 and descricao ~ '^VOLANTE';
-- nomes no padrão da PAM (peça SP do estoque leva o nome da pintada, que é o custo usado)
update public.orcamento_itens i set descricao = v.descricao
  from (values ('337785','337785'), ('312304','312304'), ('311294','311294'), ('334192','334192'), ('335958','335958'),
               ('312222','312222'), ('333976','333976'), ('335956','335956'), ('318693','312218'), ('318720','306479'),
               ('342066','312214'), ('313278','313278'), ('337772','337772'), ('300781','300781'), ('338368','338368'),
               ('341515','335379'), ('318719','306468')) x(cod, pam)
  join public.precos_vigentes v on v.marca = 'PAM' and v.modalidade = 'CIF' and v.codigo = x.pam
 where i.orcamento_id = 521 and i.codigo_fornecedor = x.cod;
update public.orcamento_itens set descricao = 'REDUÇÃO-FLS RFF.10 400 250' where orcamento_id = 521 and codigo_fornecedor = '109.36';
update public.orcamento_itens i set ordem = r.n
  from (select id, row_number() over (order by ordem) n from public.orcamento_itens where orcamento_id = 521) r where i.id = r.id;
-- item 14 (retenção fechamento rápido): nome padrão PAM pedido pelo Victor; custo continua o da BASE (Angolini R$ 3.961,85)
update public.orcamento_itens set descricao = 'VAL-RET VRPUS35_NBR_R09.10 200'
 where orcamento_id = 521 and descricao = 'VÁLVULA RETENÇÃO FECHAMENTO RÁPIDO FF10 DN 200';
-- tampão DN 900 CL D400: custo R$ 1.300 e venda R$ 3.600 (Victor, 07/12/2026)
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id)
values ('36252d4b-ab70-46a6-9f91-c4b4782edbcb', null, 1300, 'Victor 07/12/2026 (custo do tampão DN 900 CL D400)', 'e7c76f8e-9885-429a-bd17-a3761c36b594');
select set_config('mt.aplicar_margem','0',true);
update public.orcamento_itens set custo_com_ipi = 1300 where orcamento_id = 521 and produto_id = '36252d4b-ab70-46a6-9f91-c4b4782edbcb';
update public.orcamento_itens set multiplicador = round((3600 - 0.001) * (1 - encargos) / 1300, 6)
 where orcamento_id = 521 and produto_id = '36252d4b-ab70-46a6-9f91-c4b4782edbcb';
commit;

-- Ajuste (Victor, 07/12/2026): ventosa VTF DN 50 vendida a R$ 4.544,00 a unidade (as 2 linhas); custo não muda.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
update public.orcamento_itens set multiplicador = round((4544 - 0.001) * (1 - encargos) / (custo_com_ipi * (1 - desconto)), 6)
 where orcamento_id = 521 and descricao = 'VENTOSA VTF.10/16/25 50';
commit;

-- Ajuste (Victor, 07/12/2026): as 2 linhas de VENTOSA VTF.10/16/25 50 (idênticas) viram 1 linha com 2 un.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
update public.orcamento_itens set quantidade = 2 where id = 2679 and orcamento_id = 521;
delete from public.orcamento_itens where id = 2694 and orcamento_id = 521;
update public.orcamento_itens i set ordem = r.n
  from (select id, row_number() over (order by ordem) n from public.orcamento_itens where orcamento_id = 521) r where i.id = r.id;
commit;

-- Ajuste (Victor, 07/12/2026): tira o "L=… M" dos tubos (o nome PAM já tem o comprimento em mm). Migração 79.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
update public.orcamento_itens set descricao = regexp_replace(descricao, '\s+L=\s*[0-9.,]+\s*M$', '')
 where orcamento_id = 521 and descricao ~ '^TUBO T[A-Z]+\.[0-9/]+ [0-9]+ [0-9]{3,5}\s+L=\s*[0-9.,]+\s*M$';
commit;

-- Ajuste (Victor, 07/12/2026: "deixa separado ao invés de juntar, seguir a sequência da planilha"): a ventosa volta a
-- 2 linhas (itens 50 e 87 da requisição), a 2ª depois da gaveta com cabeçote; mesmo preço (R$ 4.544).
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
update public.orcamento_itens set quantidade = 1 where id = 2679 and orcamento_id = 521;
insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
       unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega, desconto)
select orcamento_id, (select ordem from public.orcamento_itens where orcamento_id = 521 and descricao = 'RSGV R23FC_GTW_R08.10/16 50'),
       origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao, unidade, 1, custo_com_ipi, aliquota_ipi,
       multiplicador, preco_com_ipi, entrega, desconto
  from public.orcamento_itens where id = 2679;
update public.orcamento_itens n set multiplicador = (select multiplicador from public.orcamento_itens where id = 2679)
 where n.orcamento_id = 521 and n.descricao = 'VENTOSA VTF.10/16/25 50' and n.id <> 2679;
update public.orcamento_itens i set ordem = r.n
  from (select id, row_number() over (order by ordem, id) n from public.orcamento_itens where orcamento_id = 521) r where i.id = r.id;
commit;
