-- JÁ APLICADO em 15/12/2026: 3 orçamentos AQUA PERNAMBUCO S.A. (CNPJ 65.613.958/0001-01, cadastrado aqui pela BrasilAPI),
-- cotações AQUA 1061 ID 8024 (DN 900), (DN 800, sem nº de ID no e-mail), ID 8026 (DN 600); entrega Escada-PE, CIF. Não rodar de novo.
-- Victor: "só itens que a gente tem o custo no sistema". Regras: conexões > DN 300, carretel/placa = Angolini (coluna C/IPI);
-- até DN 300 = PAM pintada; JDTA 600 = PAM (tem na tabela), 800/900 = Angolini; tubos > DN 700 = Angolini por metro × 1,6
-- (aba de vedação = mais 1 flange da linha PF); DN 600 = fabricado (TK9JGSAZ/m + flanges FA.10_SP + solda) × 1,05;
-- junta plana c/ alma DN 100/150/200 = ANEL ABF C/ ALMA METALICA; DN 600/800/900 = ANEL ABF (sem alma no cadastro).
-- Fora (sem custo no sistema ou não trabalhamos): colar de tomada DN 600/800/900 saída 1", redução 600×600 (pedido estranho),
-- flange plano p/ solda aço A105, escadas, registro de esfera bronze, tubo aço carbono, tampão articulado DN 800.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
insert into public.clientes (documento, razao_social, endereco, bairro, cidade, uf, cep, telefone)
select '65.613.958/0001-01','AQUA PERNAMBUCO S.A.','RUA PADRE CARAPUCEIRO, 733','BOA VIAGEM','RECIFE','PE','51020-280','(11) 3830-2600'
 where not exists (select 1 from public.clientes where regexp_replace(coalesce(documento,''),'\D','','g')='65613958000101');
create temp table l (orc int, ord int, tipo text, chave text, qtd numeric, dn int, comp numeric, ext text) on commit drop;
insert into l values
-- ID 8024 (DN 900)
(1,1,'A','27.17',4,null,null,null),(1,2,'A','220.43',1,null,null,null),(1,3,'A','81.17',2,null,null,null),(1,4,'A','101.18',2,null,null,null),
(1,5,'AT',null,2,900,1.00,'FPA'),(1,6,'A','129.99',2,null,null,null),
(1,8,'AT',null,1,900,0.60,'FF'),(1,9,'AT',null,3,900,1.00,'FF'),(1,10,'AT',null,4,900,1.20,'FF'),(1,11,'AT',null,1,900,2.10,'FF'),
(1,12,'E','ANEL ABF C/ ALMA METALICA DN 100',2,null,null,null),(1,13,'E','ANEL ABF C/ ALMA METALICA DN 200',4,null,null,null),
(1,14,'E','ANEL ABF DN 900',21,null,null,null),(1,15,'E','ANEL ABF C/ ALMA METALICA DN 100',2,null,null,null),
-- (DN 800, sem nº de ID no e-mail)
(2,1,'A','220.40',1,null,null,null),(2,2,'A','81.16',2,null,null,null),(2,3,'T','311304',2,null,null,null),
(2,4,'AT',null,2,800,0.70,'FPA'),(2,5,'A','129.94',2,null,null,null),
(2,7,'AT',null,1,800,0.50,'FF'),(2,8,'AT',null,2,800,1.40,'FF'),(2,9,'AT',null,1,800,1.81,'FF'),(2,10,'AT',null,1,800,4.00,'FF'),
(2,11,'E','ANEL ABF C/ ALMA METALICA DN 150',2,null,null,null),(2,12,'E','ANEL ABF C/ ALMA METALICA DN 200',4,null,null,null),
(2,13,'E','ANEL ABF DN 800',13,null,null,null),(2,14,'E','ANEL ABF C/ ALMA METALICA DN 150',2,null,null,null),
-- ID 8026 (DN 600)
(3,1,'T','335963',1,null,null,null),(3,2,'A','81.14',2,null,null,null),(3,3,'F',null,2,600,0.70,'FPA'),
(3,6,'F',null,1,600,0.40,'FF'),(3,7,'F',null,2,600,1.20,'FF'),(3,8,'F',null,2,600,1.80,'FF'),
(3,9,'E','ANEL ABF C/ ALMA METALICA DN 100',4,null,null,null),(3,10,'E','ANEL ABF C/ ALMA METALICA DN 100',2,null,null,null),
(3,11,'E','ANEL ABF DN 600',13,null,null,null);

create temp table novo (orc int, id bigint) on commit drop;
insert into novo select g, public.criar_orcamento(null) from generate_series(1,3) g;
update public.orcamentos o set cliente_id=c.id, cliente_nome=c.razao_social, cliente_documento=c.documento, cliente_ie=c.ie,
  cliente_contribuinte=c.contribuinte_icms, entrega_cidade='ESCADA', entrega_uf='PE',
  entrega_endereco='AV. SEVERINO FRANCISCO DOS SANTOS, S/N, DISTRITO INDUSTRIAL, GALPÃO 4, CEP 55.500-000',
  obra = case n.orc when 1 then 'AQUA 1061 — ID 8024 (DN 900)' when 2 then 'AQUA 1061 (DN 800)' else 'AQUA 1061 — ID 8026 (DN 600)' end
 from novo n, public.clientes c where o.id=n.id and regexp_replace(c.documento,'\D','','g')='65613958000101' and c.excluido_em is null;

insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega, desconto)
select n.id, l.ord, 'TABELA', v.marca, v.codigo, null, v.descricao, 'FFD', 'ÁGUA', 'UN', l.qtd, v.preco_com_ipi, coalesce(v.ipi,0), 1, 0, '15', 0
  from l join novo n on n.orc=l.orc join public.precos_vigentes v
    on (l.tipo='T' and v.marca='PAM' and v.modalidade='CIF' and v.codigo=l.chave) or (l.tipo='A' and v.marca='ANGOLINI' and v.modalidade='FOB' and v.codigo=l.chave)
union all
select n.id, l.ord, 'ESTOQUE', null, p.codigo, p.id, e.descricao, 'BOR', 'ÁGUA', 'UN', l.qtd, e.valor_unitario, 0, 1, 0,
       case when e.saldo >= l.qtd then 'IMEDIATO' else '15' end, 0
  from l join novo n on n.orc=l.orc join public.estoque_valorizado e on e.descricao=l.chave join public.produtos p on p.id=e.id and p.excluido_em is null
 where l.tipo='E'
union all
select n.id, l.ord, 'FABRICADO', 'ANGOLINI', null, null,
       format('TUBO FD K9 %s PN10 DN %s L=%s M', case l.ext when 'FF' then 'FF' else 'FLANGE E PONTA C/ ABA' end, l.dn, replace(to_char(l.comp,'FM0.00'),'.',',')),
       'FFD','ÁGUA','UN', l.qtd,
       round(round((t.metro*l.comp + t.ff + t.us*1.3)::numeric,4)*1.0325,4), 0.0325, 1, 0, '15', 0
  from l join novo n on n.orc=l.orc
  cross join lateral (select (cfg.valor->(l.dn::text)->>'metro')::numeric metro,
       (case when l.ext='FF' then (cfg.valor->(l.dn::text)->>'ffFlanges')::numeric else 2*(cfg.valor->(l.dn::text)->>'pfFlanges')::numeric end) ff,
       (case when l.ext='FF' then (cfg.valor->(l.dn::text)->>'ffUsinagem')::numeric else 2*(cfg.valor->(l.dn::text)->>'pfUsinagem')::numeric end) us
       from public.configuracoes cfg where cfg.chave='tubos_angolini') t
 where l.tipo='AT'
union all
select n.id, l.ord, 'FABRICADO', 'MT', null, null,
       format('TUBO %s.10 600 %s', case l.ext when 'FF' then 'TFL' else 'TFP' end, (l.comp*1000)::int) || case when l.ext='FPA' then ' C/ ABA' else '' end,
       'FFD','ÁGUA','UN', l.qtd,
       round((t.preco_com_ipi*l.comp + (f.preco_com_ipi + round(3.14*600*0.285,4))*2)*1.05,4), 0.0325, 1, 0, '15', 0
  from l join novo n on n.orc=l.orc
  join public.precos_vigentes t on t.marca='PAM' and t.modalidade='CIF' and t.descricao='TUBO TK9JGSAZ 600 6000'
  join public.precos_vigentes f on f.marca='PAM' and f.modalidade='CIF' and f.descricao='FLANGE-AVULSO FA.10_SP 600'
 where l.tipo='F';

-- tubos Angolini > DN 700: multiplicador 1,6
update public.orcamento_itens i set multiplicador=round(1.6*(1-i.encargos),8)
  from novo n where i.orcamento_id=n.id and i.marca='ANGOLINI' and i.origem='FABRICADO';

do $$ begin
  if (select count(*) from public.orcamento_itens i join novo n on n.id=i.orcamento_id) <> 36 then raise exception 'faltou item: %',
     (select count(*) from public.orcamento_itens i join novo n on n.id=i.orcamento_id); end if;
  if exists (select 1 from public.orcamentos o join novo n on n.id=o.id where o.cliente_id is null) then raise exception 'sem cliente'; end if;
end $$;
select n.orc, o.id, o.numero from novo n join public.orcamentos o on o.id=n.id order by 1;
commit;

-- JÁ APLICADO em 15/12/2026: Victor "pode tirar os tubos acima de dn 700" → saem os tubos Angolini dos nº 21 e 22.
delete from public.orcamento_itens where orcamento_id in (587,588) and origem='FABRICADO' and marca='ANGOLINI' and descricao like 'TUBO FD K9%';
-- JÁ APLICADO em 15/12/2026: Victor "pode tirar esses itens com dn acima de 700" → saem todos os itens DN 800/900 dos nº 21 e 22.
delete from public.orcamento_itens where orcamento_id in (587,588) and descricao ~ 'DN (800|900)\M';
-- JÁ APLICADO em 15/12/2026: Victor "pode juntar tudo no 23" → itens dos nº 21 e 22 passam para o nº 23 (depois dos dele,
-- na ordem 21 → 22); nº 21 e 22 ficam CANCELADO.
update public.orcamento_itens i set orcamento_id=589, ordem = 100 + case i.orcamento_id when 587 then 0 else 50 end + i.ordem where i.orcamento_id in (587,588);
update public.orcamento_itens i set ordem = r.n from (select id, row_number() over (order by ordem) n from public.orcamento_itens where orcamento_id=589) r where i.id=r.id;
update public.orcamentos set status='CANCELADO' where id in (587,588);
update public.orcamentos set obra='AQUA 1061 — ID 8024, 8026 e DN 800' where id=589;
