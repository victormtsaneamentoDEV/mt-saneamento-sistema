-- JÁ APLICADO em 18/12/2026 (nº 25, id 606): orçamento FRIGORIFICO NUTRIBRAS S.A. (CNPJ 08.090.575/0001-88, Vera-MT; cliente novo,
-- dados da Receita pela BrasilAPI; sem IE = não contribuinte pelo gatilho). 7 linhas na ordem do pedido, tabela PAM CIF.
-- Registro gaveta 4" flange = RSGV R23FV_GTW_R08 100 (com volante). Extremidade PF DN 100 só existe SP na tabela (EFP.10/16_SP);
-- extremidade BF = CEFJGS_VG.10/16; curvas JGS c/ anel EPDM; "tee DeFoFo bolsa/flange 100×50" = TÊ-BOL-FL TJGSF 100 50.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
create temp table cli (id bigint) on commit drop;
insert into cli select id from public.clientes where regexp_replace(coalesce(documento,''),'\D','','g')='08090575000588' and excluido_em is null;
with x as (insert into public.clientes (documento, razao_social, endereco, bairro, cidade, uf, cep, telefone)
  select '08.090.575/0001-88','FRIGORIFICO NUTRIBRAS S. A.','RODOVIA MT-225, S/N, KM 12 BRCAO B','ZONA RURAL','VERA','MT','78880-000','(65) 9279-6154'
  where not exists (select 1 from cli) returning id) insert into cli select id from x;
create temp table l (ord int, cod text, qtd numeric) on commit drop;
insert into l values (1,'E338349-02',1),(2,'318705',1),(3,'304793',2),(4,'318705',2),(5,'E333975-01',2),(6,'E333899-01',4),(7,'E318031-01',7);
create temp table novo (id bigint) on commit drop;
insert into novo select public.criar_orcamento(null);
update public.orcamentos o set cliente_id=c.id, cliente_nome=c.razao_social, cliente_documento=c.documento, cliente_ie=c.ie,
  cliente_contribuinte=c.contribuinte_icms, entrega_cidade='VERA', entrega_uf='MT'
 from novo n, cli k join public.clientes c on c.id=k.id where o.id=n.id;
insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega, desconto)
select n.id, l.ord, 'TABELA', 'PAM', v.codigo, null, v.descricao, 'FFD', 'ÁGUA', 'UN', l.qtd, v.preco_com_ipi, coalesce(v.ipi,0), 1, 0, '15', 0
  from l cross join novo n join public.precos_vigentes v on v.marca='PAM' and v.modalidade='CIF' and v.codigo=l.cod;
do $$ begin if (select count(*) from public.orcamento_itens i join novo n on n.id=i.orcamento_id)<>7 then raise exception 'faltou item'; end if; end $$;
select o.id, o.numero, o.cliente_contribuinte, (select json_agg(json_build_object('o',ordem,'d',descricao,'q',quantidade,'c',round(custo_com_ipi,2),'p',preco_com_ipi) order by ordem) from public.orcamento_itens where orcamento_id=o.id) itens,
  (select sum(quantidade*preco_com_ipi) from public.orcamento_itens where orcamento_id=o.id) total
  from novo n join public.orcamentos o on o.id=n.id;
commit;

-- JÁ APLICADO em 18/12/2026: Victor "manda sem volante" → item 1 = RSGV R23FN_GTW_R08.10/16 100 (sem acionamento). Total R$ 8.635.
update public.orcamento_itens i set codigo_fornecedor=v.codigo, descricao=v.descricao, custo_com_ipi=v.preco_com_ipi, aliquota_ipi=coalesce(v.ipi,0)
 from public.precos_vigentes v where v.marca='PAM' and v.modalidade='CIF' and v.codigo='338349' and i.orcamento_id=606 and i.ordem=1;

-- JÁ APLICADO em 18/12/2026: Victor "busca a versão pintada" → extremidades PF = EFP.10/16 100 (306402) e BF = EFJGS.10/16_EPDM 100
-- (E304793-02). Curvas, tê e gaveta já eram as pintadas. Total R$ 8.753.
update public.orcamento_itens i set codigo_fornecedor=v.codigo, descricao=v.descricao, custo_com_ipi=v.preco_com_ipi, aliquota_ipi=coalesce(v.ipi,0)
 from (values (2,'306402'),(3,'E304793-02'),(4,'306402')) m(o,c) join public.precos_vigentes v on v.marca='PAM' and v.modalidade='CIF' and v.codigo=m.c
 where i.orcamento_id=606 and i.ordem=m.o;
