-- JÁ APLICADO em 09/12/2026: orçamentos id 532 (nº 8, FOFO) e id 533 (nº 9, válvulas), vendedor Victor. Não rodar de novo.
-- 2 orçamentos para GANEM ENGENHARIA LTDA EPP (pedido via representante, prazo 11/12/2026), na margem por
-- grupo (Victor, 09/12/2026: "usando o modelo de margem antigo"; "faça em 2 propostas diferentes"):
--   A) "PEDIDO DE COTAÇÃO FOFO 07-12-26" (43 linhas)  B) "Lista Válvulas DEZ-26" (28 linhas).
-- Cliente ainda não cadastrado (sem CNPJ): orçamento sem cliente_id, só o nome. Mesma sequência da planilha, linhas
-- repetidas separadas. Nome dos itens = nome padrão da PAM.
-- Fontes: E = estoque (custo do cadastro; nome PAM ao lado); P = tabela PAM CIF; A = Angolini (sem IPI, preço de
-- esgoto quando o item é ESG); F = tubo fabricado (TUBINTK9, esgoto): (tubo R$/m × L + (FA PAM + solda 3,14·DN·0,285)
-- × flanges + adicional TFP 50) × 1,05; V = avulso SEM VALOR (custo 0, para o Victor preencher).
-- Escolhas: anel c/ alma = ARRUELA ABMF (PAM); "arruela ved. borracha p/ flange" = ANEL ABF comum (CBI); tampa de
-- registro = tampão T5 (TD5); válvula borboleta "bi iso" = VBF.10WCV_BIEXC (bi-excêntrica, volante); gaveta "CAB" =
-- R23FC_GTW (cabeçote); gaveta DN 500 "c/ atuador elétrico" = R23FN_GTW 500 SEM o atuador; gaveta DN 700 = R23FCVR_GTW;
-- retenção wafer DN 500 = VRPD (dupla portinhola); ventosa "QUAD" = VQF (quádrupla função) água PLENA / esgoto ESG 80/100;
-- tocos com faixa de comprimento: maior medida da faixa (1,50 / 4,50 / 5,80 m); conexões DN 700 = Angolini.
-- Sem valor (avulso): parafuso 27 × 130 (não temos) e os 4 tirantes (inox duplex / aço carbono).
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);

create temp table fab on commit drop as
select d.chave, round(((t.preco_com_ipi * d.mm / 1000.0) + (f.preco_com_ipi + round(3.14 * d.dn * 0.285, 4)) * d.fl + d.adic) * 1.05, 4) custo
from (values ('TUBO TFL.10/16 100 1500', 100, 1500, 2, 0), ('TUBO TFL.10/16 100 4500', 100, 4500, 2, 0),
             ('TUBO TFL.10/16 100 5800', 100, 5800, 2, 0), ('TUBO TFL.10 600 1500', 600, 1500, 2, 0),
             ('TUBO TFP.10 700 1500', 700, 1500, 1, 50)) d(chave, dn, mm, fl, adic)
join public.precos_vigentes t on t.marca = 'PAM' and t.modalidade = 'CIF' and t.descricao ~ ('^TUBO TUBINTK9 ' || d.dn || ' [67]000$')
join public.precos_vigentes f on f.marca = 'PAM' and f.modalidade = 'CIF'
 and f.descricao = case when d.dn <= 150 then 'FLANGE-AVULSO FA.10/16_SP ' || d.dn else 'FLANGE-AVULSO FA.10_SP ' || d.dn end;

-- (lista, ordem, tipo, chave, qtd, aplicação, nome PAM p/ estoque/Angolini/avulso)
create temp table spec (lista text, ord int, tipo text, chave text, qtd numeric, apl text, nome text) on commit drop;
insert into spec values
 ('A',1,'E','328895',14,'ESGOTO','ARRUELA ABMF.10/16/25/40 100'),
 ('A',2,'E','328896',1,'ESGOTO','ARRUELA ABMF.10/16/25/40 150'),
 ('A',3,'E','328898',4,'ESGOTO','ARRUELA ABMF.10/16/25/40 250'),
 ('A',4,'P','328905',20,'ESGOTO',null),
 ('A',5,'P','328906',19,'ESGOTO',null),
 ('A',6,'P','328907',28,'ESGOTO',null),
 ('A',7,'P','328908',2,'ESGOTO',null),
 ('A',8,'E','3fcc109d',22,'ESGOTO',null),
 ('A',9,'E','dea87872',22,'ESGOTO',null),
 ('A',10,'E','333976',12,'ESGOTO','CURVA-FLS C90FF.10/16 100'),
 ('A',11,'A','43.16',1,'ESGOTO','EXTREMIDADE-FL-PTA EFP.10 700'),
 ('A',12,'E','306402',2,'ESGOTO','EXTREMIDADE-FL-PTA EFP.10/16 100'),
 ('A',13,'E','306405',1,'ESGOTO','EXTREMIDADE-FL-PTA EFP.10/16 150'),
 ('A',14,'A','55.16',2,'ESGOTO','FLANGE-CEGO FC.10 700'),
 ('A',15,'E','335962',8,'ESGOTO','JUNTA-DESM JDTA_R08.10 500'),
 ('A',16,'E','335963',5,'ESGOTO','JUNTA-DESM JDTA_R08.10 600'),
 ('A',17,'A','220.37',4,'ESGOTO','JUNTA-DESM JDTA_R08.10 700'),
 ('A',18,'E','fc5eb8e7',208,'ESGOTO',null),
 ('A',19,'E','2544fc23',272,'ESGOTO',null),
 ('A',20,'E','87b73bb3',80,'ESGOTO',null),
 ('A',21,'E','66b53a48',136,'ESGOTO',null),
 ('A',22,'V','0.065',96,'ESGOTO','PARAFUSO SEXTAVADO AÇO GALVANIZADO A FOGO 27/130 C/ PORCA'),
 ('A',23,'P','311288',1,'ESGOTO',null),
 ('A',24,'E','300781',12,'ÁGUA',null),
 ('A',25,'V','0',60,'ESGOTO','TIRANTE C/ PORCAS E ARRUELAS AÇO INOX ASTM A182 DUPLEX 2205 27X250'),
 ('A',26,'V','0',20,'ESGOTO','TIRANTE C/ PORCAS E ARRUELAS AÇO INOX ASTM A182 DUPLEX 2205 27X500'),
 ('A',27,'V','0',48,'ESGOTO','TIRANTE C/ PORCAS E ARRUELAS AÇO INOX ASTM A182 DUPLEX 2205 30X280'),
 ('A',28,'V','0',24,'ESGOTO','TIRANTE AÇO CARBONO 27X350 C/ 3 PORCAS E 2 ARRUELAS'),
 ('A',29,'F','TUBO TFL.10/16 100 1500',1,'ESGOTO',null),
 ('A',30,'F','TUBO TFL.10/16 100 4500',1,'ESGOTO',null),
 ('A',31,'F','TUBO TFL.10/16 100 5800',1,'ESGOTO',null),
 ('A',32,'F','TUBO TFL.10 600 1500',1,'ESGOTO',null),
 ('A',33,'F','TUBO TFP.10 700 1500',1,'ESGOTO',null),
 ('A',34,'P','338467',4,'ESGOTO',null),
 ('A',35,'P','338467',1,'ESGOTO',null),
 ('A',36,'P','340492',1,'ESGOTO',null),
 ('A',37,'P','E338351-01',13,'ESGOTO',null),
 ('A',38,'P','351383',4,'ESGOTO',null),
 ('A',39,'P','351361',2,'ESGOTO',null),
 ('A',40,'P','E338349-01',13,'ESGOTO',null),
 ('A',41,'P','351630',4,'ESGOTO',null),
 ('A',42,'P','343360',9,'ÁGUA',null),
 ('A',43,'P','343364',7,'ESGOTO',null);
-- Lista de válvulas: mesmas peças, na sequência e quantidades da planilha.
insert into spec values
 ('B',1,'P','338467',4,'ESGOTO',null), ('B',2,'P','338467',1,'ESGOTO',null), ('B',3,'P','340492',1,'ESGOTO',null),
 ('B',4,'P','E338351-01',1,'ESGOTO',null), ('B',5,'P','E338351-01',1,'ESGOTO',null), ('B',6,'P','E338351-01',3,'ESGOTO',null),
 ('B',7,'P','E338351-01',3,'ESGOTO',null), ('B',8,'P','E338351-01',1,'ESGOTO',null), ('B',9,'P','E338351-01',2,'ESGOTO',null),
 ('B',10,'P','E338351-01',2,'ESGOTO',null), ('B',11,'P','351383',4,'ESGOTO',null), ('B',12,'P','351361',2,'ESGOTO',null),
 ('B',13,'P','E338349-01',3,'ESGOTO',null), ('B',14,'P','E338349-01',2,'ESGOTO',null), ('B',15,'P','E338349-01',2,'ESGOTO',null),
 ('B',16,'P','E338349-01',3,'ESGOTO',null), ('B',17,'P','E338349-01',1,'ESGOTO',null), ('B',18,'P','E338349-01',1,'ESGOTO',null),
 ('B',19,'P','E338349-01',1,'ESGOTO',null), ('B',20,'P','351630',4,'ESGOTO',null),
 ('B',21,'P','343360',2,'ÁGUA',null), ('B',22,'P','343360',3,'ÁGUA',null), ('B',23,'P','343360',1,'ÁGUA',null), ('B',24,'P','343360',3,'ÁGUA',null),
 ('B',25,'P','343364',3,'ESGOTO',null), ('B',26,'P','343364',2,'ESGOTO',null), ('B',27,'P','343364',1,'ESGOTO',null), ('B',28,'P','343364',1,'ESGOTO',null);

create temp table novo (lista text, id bigint) on commit drop;
insert into novo select 'A', public.criar_orcamento(null);
insert into novo select 'B', public.criar_orcamento(null);
update public.orcamentos o set cliente_nome = 'GANEM ENGENHARIA LTDA EPP',
       obra = case n.lista when 'A' then 'LISTA DE MATERIAIS HIDRÁULICOS - FOFO' else 'LISTA DE MATERIAIS HIDRÁULICOS - VÁLVULAS' end
  from novo n where o.id = n.id;

insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega, desconto)
select n.id, s.ord, x.origem, x.marca, x.codigo, x.produto_id, x.descricao,
       case when x.descricao ~ '^(ANEL|ARRUELA)' then 'BOR' when x.descricao ~ 'INOX' then 'INOX' when x.descricao ~ '^(PARAFUSO|TIRANTE)' then 'AÇO'
            when x.descricao ~ '^(TOCO|TUBO)' then 'FF' else 'FFD' end,
       s.apl, x.unidade, s.qtd, x.custo, x.ipi, 1, 0, x.entrega, 0
  from spec s join novo n on n.lista = s.lista
  cross join lateral (
    select 'ESTOQUE' origem, null::text marca, p.codigo, p.id produto_id, coalesce(s.nome, e.descricao) descricao, e.unidade,
           e.valor_unitario custo, coalesce(p.aliquota_ipi, 0.0325) ipi,
           case when e.saldo >= s.qtd then 'IMEDIATO' else '15' end entrega
      from public.produtos p join public.estoque_valorizado e on e.id = p.id
     where s.tipo = 'E' and p.codigo = s.chave and p.excluido_em is null
    union all
    select 'TABELA', v.marca, v.codigo, null, coalesce(s.nome, v.descricao), case when v.unidade = 'M' then 'M' else 'UN' end,
           case when v.marca = 'ANGOLINI' then (case when s.apl = 'ESGOTO' then coalesce(v.preco_sem_ipi_esgoto, v.preco_sem_ipi) else v.preco_sem_ipi end)
                else v.preco_com_ipi end,
           case when v.marca = 'ANGOLINI' then 0 else coalesce(v.ipi, 0.0325) end, '15'
      from public.precos_vigentes v
     where s.tipo in ('P','A') and v.codigo = s.chave
       and v.marca = case when s.tipo = 'A' then 'ANGOLINI' else 'PAM' end and (s.tipo = 'A' or v.modalidade = 'CIF')
    union all
    select 'FABRICADO', 'MT', null, null, s.chave, 'UN', f.custo, 0.0325, '15' from fab f where s.tipo = 'F' and f.chave = s.chave
    union all
    select 'AVULSO', null, null, null, s.nome, 'UN', 0, s.chave::numeric, '15' where s.tipo = 'V'
  ) x;

commit;

-- 09/12/2026 (Victor: "deixe apenas os itens que a gente trabalha, o resto pode tirar"): saem do nº 8 (id 532) as 5 linhas
-- avulsas sem valor (parafuso 27 × 130 e os 4 tirantes); itens renumerados (43 → 38). O nº 9 ficou igual. JÁ APLICADO.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
delete from public.orcamento_itens where orcamento_id = 532 and origem = 'AVULSO' and custo_com_ipi = 0;
update public.orcamento_itens i set ordem = r.n
  from (select id, row_number() over (order by ordem) n from public.orcamento_itens where orcamento_id = 532) r where i.id = r.id;
commit;

-- 09/12/2026 (Victor: "passa os orçamentos do Ganem, apenas os meus, para essa conta"): nº 8 (532) e nº 9 (533) saem da
-- margem por grupo e passam à conta com lucro líquido de 10% (multiplicador 1; o banco recalcula). CIF, sem UF.
-- nº 8 (comissão 5%, não contribuinte): R$ 1.224.235 → R$ 1.425.094; nº 9 (comissão 2%): R$ 784.158 → R$ 857.903.
-- Os do Marco (nº 21 e 22) não mudaram. JÁ APLICADO.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
update public.orcamentos set margem_por_grupo = false where id in (532, 533);
update public.orcamento_itens set multiplicador = 1, multiplicador_antes_ajuste = null where orcamento_id in (532, 533);
commit;

-- 09/12/2026 (Victor: "o Ganem são para esse lugar"): entrega em SERRA/ES nos nº 8 e 9 (fora de MT: ICMS 3,6%).
-- nº 8 está como NÃO contribuinte → entra DIFAL (ES): R$ 1.425.094 → R$ 1.603.873; nº 9 (contribuinte não informado,
-- sem DIFAL): R$ 857.903 → R$ 873.377. JÁ APLICADO (endereço completo só no banco).
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
update public.orcamentos set entrega_cidade = 'SERRA', entrega_uf = 'ES' where id in (532, 533);
commit;

-- JÁ APLICADO em 09/12/2026 (Victor: "quero ver como vai ficar com a margem em cima do custo de 65%"):
-- nº 8 e nº 9 do Ganem com preço = custo × 1,65 (margem fixa; mudar frete/UF não muda o preço).
-- Resultado: nº 8 (FOB, comissão 5%, DIFAL 5%) nota R$ 1.278.386, lucro líquido R$ 100.653 (7,9%);
--            nº 9 (CIF, comissão 2%) nota R$ 808.664, lucro líquido R$ 44.867 (5,5%).
begin;
update orcamentos set margem_por_grupo = true where id in (532, 533);
update orcamento_itens set multiplicador = round(1.65 * (1 - encargos), 8), multiplicador_antes_ajuste = null
 where orcamento_id in (532, 533);
commit;

-- JÁ APLICADO em 09/12/2026 (migração 82, margem editável): nº 8 e nº 9 com o campo "Margem sobre o custo" = 65%.
update orcamentos set margem_custo = 1.65 where id in (532, 533);

-- JÁ APLICADO em 09/12/2026 (Victor, foto da planilha com as válvulas/ventosas em amarelo: "retire esses itens"):
-- nº 8 sem as válvulas borboleta 600/700, gavetas DN 200 (13), DN 500 c/ atuador (4), DN 700 (2), retenção DN 500
-- e ventosas DN 100 água/esgoto. A gaveta DN 100 (13, linha sem amarelo) ficou. 29 itens, total R$ 452.333.
begin;
delete from orcamento_itens where orcamento_id = 532 and id in (2882,2883,2884,2885,2886,2887,2889,2890,2891);
update orcamento_itens i set ordem = n.rn
  from (select id, row_number() over (order by ordem) rn from orcamento_itens where orcamento_id = 532) n
 where i.id = n.id and i.ordem <> n.rn;
commit;

-- JÁ APLICADO em 09/12/2026 (Victor: "tira as válvulas borboletas e as ventosas também"): nº 9 (id 533) sem as
-- borboletas DN 600/700 e as ventosas DN 100 (água e esgoto). Ficaram as gavetas e a retenção: 17 itens, R$ 354.397.
begin;
delete from orcamento_itens where orcamento_id = 533 and descricao ~ '^(VÁLV-BORB|VENT )';
update orcamento_itens i set ordem = n.rn
  from (select id, row_number() over (order by ordem) rn from orcamento_itens where orcamento_id = 533) n
 where i.id = n.id and i.ordem <> n.rn;
commit;

-- JÁ APLICADO em 09/12/2026 (Victor: "por que está puxando para esgoto? É água"): itens do nº 8 e nº 9 → ÁGUA
-- (tinham entrado como ESGOTO pelo "ESG" da planilha do cliente). Preços não mudam.
update orcamento_itens set aplicacao = 'ÁGUA' where orcamento_id in (532, 533) and aplicacao <> 'ÁGUA';

-- JÁ APLICADO em 09/12/2026 (Victor, logo depois: "deixa como esgoto então, você estava certo"): volta ao que era —
-- tudo ESGOTO, menos o tampão T5 DN 100 do nº 8 (id 2872), que já era ÁGUA (conferido na auditoria).
update orcamento_itens set aplicacao = 'ESGOTO' where orcamento_id in (532, 533) and id <> 2872;
