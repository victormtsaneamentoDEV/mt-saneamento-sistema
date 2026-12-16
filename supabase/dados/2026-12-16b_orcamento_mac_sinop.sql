-- JÁ APLICADO em 16/12/2026 (nº 24, id 601): orçamento MAC ENGENHARIA E CONSTRUTORA LTDA (cliente 3443, já cadastrado), cotação
-- "Águas de Sinop — EEE", entrega Sinop-MT, esgoto. Mesma sequência da planilha; fora (não temos no sistema): bomba EBARA,
-- barra DeFoFo, adaptador flange×PEAD, tê PEAD, jogos de parafusos+junta EPDM (kit não existe mais), tubo-guia inox, corrente.
-- Tês FF DN 200 sem PAM na tabela → cadastro do estoque; redução FF 200×80 sem PAM → Angolini (C/IPI).
-- Retenção portinhola única = VRPUS35; gaveta Euro 23 c/ volante = RSGV R23FV_GTW_R08 (PAM). Tubos/tocos FF = fabricados.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
create temp table l (ord int, tipo text, chave text, qtd numeric, dn int, comp numeric) on commit drop;
insert into l values
(1,'A','109.16',2,null,null),(2,'F',null,2,200,2.40),(3,'T','334192',3,null,null),(4,'F',null,2,200,1.20),
(5,'T','344278',2,null,null),(6,'T','335958',2,null,null),(7,'T','E338351-02',4,null,null),
(8,'E','TÊ FF DN 200 X 200',2,null,null),(9,'E','TÊ FF DN 200 X 150',1,null,null),
(10,'T','E338350-02',1,null,null),(11,'T','335957',1,null,null),(12,'F',null,1,150,1.70),(13,'T','333901',1,null,null),
(14,'F',null,2,200,0.15),(15,'F',null,1,200,0.50);
create temp table novo (id bigint) on commit drop;
insert into novo select public.criar_orcamento(null);
update public.orcamentos o set cliente_id=c.id, cliente_nome=c.razao_social, cliente_documento=c.documento, cliente_ie=c.ie,
  cliente_contribuinte=c.contribuinte_icms, entrega_cidade='SINOP', entrega_uf='MT', obra='ÁGUAS DE SINOP — EEE'
 from novo n, public.clientes c where o.id=n.id and c.id=3443;
insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega, desconto)
select n.id, l.ord, 'TABELA', v.marca, v.codigo, null, v.descricao, 'FFD', 'ESGOTO', 'UN', l.qtd, v.preco_com_ipi, coalesce(v.ipi,0), 1, 0, '15', 0
  from l cross join novo n join public.precos_vigentes v
    on (l.tipo='T' and v.marca='PAM' and v.modalidade='CIF' and v.codigo=l.chave) or (l.tipo='A' and v.marca='ANGOLINI' and v.modalidade='FOB' and v.codigo=l.chave)
union all
select n.id, l.ord, 'ESTOQUE', null, p.codigo, p.id, e.descricao, 'FFD', 'ESGOTO', 'UN', l.qtd, e.valor_unitario, 0.0325, 1, 0,
       case when e.saldo >= l.qtd then 'IMEDIATO' else '15' end, 0
  from l cross join novo n join public.estoque_valorizado e on e.descricao=l.chave join public.produtos p on p.id=e.id and p.excluido_em is null
 where l.tipo='E'
union all
select n.id, l.ord, 'FABRICADO', 'MT', null, null, format('TUBO TFL.10 %s %s', l.dn, (l.comp*1000)::int),
       'FFD','ESGOTO','UN', l.qtd,
       round((t.preco_com_ipi*l.comp + (f.preco_com_ipi + round(3.14*l.dn*0.285,4))*2)*1.05,4), 0.0325, 1, 0, '15', 0
  from l cross join novo n
  join public.precos_vigentes t on t.marca='PAM' and t.modalidade='CIF' and t.descricao=format('TUBO TK9JGSAZ %s 6000', l.dn)
  join public.precos_vigentes f on f.marca='PAM' and f.modalidade='CIF' and f.descricao = case l.dn when 150 then 'FLANGE-AVULSO FA.10/16_SP 150' else 'FLANGE-AVULSO FA.10_SP 200' end
 where l.tipo='F';
do $$ begin
  if (select count(*) from public.orcamento_itens i join novo n on n.id=i.orcamento_id) <> 15 then raise exception 'faltou item: %',
     (select count(*) from public.orcamento_itens i join novo n on n.id=i.orcamento_id); end if;
end $$;
select o.id, o.numero, (select sum(quantidade*preco_com_ipi) from public.orcamento_itens where orcamento_id=o.id) total
  from novo n join public.orcamentos o on o.id=n.id;
commit;

-- JÁ APLICADO em 16/12/2026: Victor "um kit desse… é 8 parafusos + 1 anel abf do tamanho" → 4 jogos avulsos no nº 24
-- (custo = 8 parafusos do estoque + anel ABF comum; DN 225/250 = DN 250).
insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
  unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega, desconto)
select 601, k.ord, 'AVULSO', null, null, null, k.d, 'AÇO', 'ESGOTO', 'UN', k.q, k.c, 0.065, 1, 0, 'IMEDIATO', 0 from (values
 (16,'JOGO DE PARAFUSOS DN 200 (8 PARAFUSOS 20/90 C/ PORCA + 1 ANEL ABF DN 200)',22,8*9.1+5.1),
 (17,'JOGO DE PARAFUSOS DN 150 (8 PARAFUSOS 20/90 C/ PORCA + 1 ANEL ABF DN 150)',4,8*9.1+4.1),
 (18,'JOGO DE PARAFUSOS DN 80 (8 PARAFUSOS 16/80 C/ PORCA + 1 ANEL ABF DN 80)',2,8*7+2.4),
 (19,'JOGO DE PARAFUSOS DN 250 (8 PARAFUSOS 20/90 C/ PORCA + 1 ANEL ABF DN 250)',4,8*9.1+5.9)) k(ord,d,q,c);
-- JÁ APLICADO em 16/12/2026: Victor pediu o nome "kit parafusos <medida> e anel ABF DN <dn>".
update public.orcamento_itens set descricao = case ordem when 16 then 'KIT PARAFUSOS 20/90 E ANEL ABF DN 200' when 17 then 'KIT PARAFUSOS 20/90 E ANEL ABF DN 150' when 18 then 'KIT PARAFUSOS 16/80 E ANEL ABF DN 80' else 'KIT PARAFUSOS 20/90 E ANEL ABF DN 250' end
 where orcamento_id=601 and ordem between 16 and 19;
