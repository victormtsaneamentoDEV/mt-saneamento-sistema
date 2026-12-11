-- JÁ APLICADO em 11/12/2026: orçamento 564 (nº 18), lista "Casa de bomba - hidro-mecânico" (Hidro Vertentes). Não rodar de novo.
-- Victor: "faz esse orçamento". Cliente não identificado na lista (preencher no orçamento).
-- Fora (não trabalhamos): bomba Thebe (14), hidrômetro Krone WaterFlux (27), PVC irrigação/adesivo/solução (29–34),
-- abraçadeira U (35), barra roscada M20 (17) e porcas avulsas (16, 19: os parafusos já vão com porca).
-- Escolhas: "defofo flangeado" = gaveta R23FV_GTW (volante) / retenção VRPUS35 PN 10/16; "flange final" = flange cego;
-- "vedação plana" = anel ABF do estoque; "junta de montagem axial" = JDTA_R08; parafuso M20×80 → 20/90 do estoque;
-- tocos PN 16 fabricados (TK9JGSAZ por metro + 2 flanges FA.10/16_SP + 3,14·DN·0,285) × 1,05.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
create temp table novo (id bigint) on commit drop;
insert into novo values (public.criar_orcamento(null));
update public.orcamentos o set obra = 'CASA DE BOMBA - HIDRO-MECÂNICO (LISTA HIDRO VERTENTES)', entrega_uf = 'MT' from novo n where o.id = n.id;

create temp table l (ord int, tipo text, chave text, qtd numeric, dn int, comp numeric) on commit drop;
insert into l values
 (1,'T','E338350-02',6,null,null),(2,'T','333901',5,null,null),(3,'T','312208',2,null,null),(4,'T','311288',4,null,null),
 (5,'T','311278',4,null,null),(6,'T','311282',4,null,null),
 (7,'F',null,2,150,0.3),(8,'F',null,6,150,0.5),(9,'F',null,2,150,1.5),(10,'F',null,2,150,2),(11,'F',null,1,150,3),
 (12,'T','306467',4,null,null),(13,'E','ANEL ABF DN 150',28,null,null),
 (14,'E','PARAFUSO SEXTAVADO AÇO GALVANIZADO A FOGO 20/90',240,null,null),
 (15,'E','PARAFUSO SEXTAVADO AÇO GALVANIZADO A FOGO 16/80',120,null,null),
 (16,'T','335379',5,null,null),(17,'T','312192',2,null,null),(18,'T','E338348-02',2,null,null),(19,'T','344276',1,null,null),
 (20,'F',null,3,80,0.3),(21,'F',null,2,80,0.5),(22,'F',null,3,80,1),
 (23,'E','ANEL ABF DN 80',20,null,null),
 (24,'T','335957',12,null,null),(25,'T','335955',5,null,null),(26,'T','306041',1,null,null);

insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega, desconto)
select n.id, l.ord, 'TABELA', 'PAM', v.codigo, null, v.descricao, 'FFD', 'ÁGUA', 'UN', l.qtd, v.preco_com_ipi, coalesce(v.ipi,0), 1, 0, '15', 0
  from novo n, l join public.precos_vigentes v on v.marca='PAM' and v.modalidade='CIF' and v.codigo = l.chave where l.tipo='T'
union all
select n.id, l.ord, 'ESTOQUE', null, p.codigo, p.id, e.descricao, case when e.descricao ~ '^ANEL' then 'BOR' else 'AÇO' end, 'ÁGUA', 'UN', l.qtd,
       e.valor_unitario, coalesce(p.aliquota_ipi,0), 1, 0, case when e.saldo >= l.qtd then 'IMEDIATO' else '15' end, 0
  from novo n, l join public.estoque_valorizado e on e.descricao = l.chave join public.produtos p on p.id = e.id and p.excluido_em is null where l.tipo='E'
union all
select n.id, l.ord, 'FABRICADO', 'MT', null, null, format('TOCO TFL.16 %s %s', l.dn, (l.comp*1000)::int), 'FFD', 'ÁGUA', 'UN', l.qtd,
       round((t.preco_com_ipi * l.comp + (f.preco_com_ipi + round(3.14 * l.dn * 0.285, 4)) * 2) * 1.05, 4), 0.0325, 1, 0, '15', 0
  from novo n, l join public.precos_vigentes t on t.marca='PAM' and t.modalidade='CIF' and t.descricao = format('TUBO TK9JGSAZ %s 6000', l.dn)
               join public.precos_vigentes f on f.marca='PAM' and f.modalidade='CIF'
                and f.descricao = case l.dn when 150 then 'FLANGE-AVULSO FA.10/16_SP 150' else 'FLANGE-AVULSO FA.10/16/25/40_SP 80' end
 where l.tipo='F';

do $$ begin
  if (select count(*) from public.orcamento_itens i join novo n on n.id=i.orcamento_id) <> 26 then raise exception 'faltou item'; end if;
end $$;
select o.id, o.numero, i.ordem, i.descricao, i.quantidade, i.custo_com_ipi, i.preco_com_ipi, i.entrega
  from novo n join public.orcamentos o on o.id=n.id join public.orcamento_itens i on i.orcamento_id=o.id order by i.ordem;
commit;

-- JÁ APLICADO em 11/12/2026: cliente = CARISMA INVESTIMENTOS E PARTICIPACOES S/A (CNPJ 07.701.775/0003-03, cliente 3250),
-- Primavera do Leste-MT (Victor). Itens amarelos da lista dele = os que já tinham ficado fora.
update public.orcamentos o set cliente_id=c.id, cliente_nome=c.razao_social, cliente_documento=c.documento, cliente_ie=c.ie,
  cliente_contribuinte=c.contribuinte_icms, entrega_cidade=c.cidade, entrega_uf=c.uf, telefone=c.telefone, email=c.email
 from public.clientes c where c.id=3250 and o.id=564;
