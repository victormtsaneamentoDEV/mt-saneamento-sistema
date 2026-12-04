-- JÁ APLICADO em 02/12/2026 (orçamento id 505, nº 4 do Victor Araujo; cliente id 3466). Não rodar de novo.
-- Orçamento VALLE METALURGICA LTDA (CNPJ 42.401.706/0001-05, IE 10.848.695-8 GO → contribuinte), Abadia de Goiás/GO,
-- no nome do VICTOR ARAUJO (pedido do Victor Monteiro). Listas "Reservatórios 50 m³" (entrada DN 80 / extravasor
-- DN 150) e "Reservatórios 100 m³" (entrada DN 100 / extravasor DN 200), ferro fundido. Cliente novo cadastrado aqui.
-- Tubos flangeados PN 10 = fabricados TFL (packages/regras/src/tubos.ts): (TK9JGSAZ R$/m × L + (FA PAM + solda) × 2) × 1,05.
-- Curvas 90° flangeadas = estoque (CURVA C90 FF). Preço = custo × margem do grupo (migração 77: tubos 1,50, conexões 1,55).
begin;
insert into public.clientes (documento, razao_social, ie, endereco, cidade, uf, cep, celular, email, criado_por)
select '42401706000105', 'VALLE METALURGICA LTDA', '10.848.695-8',
       'A RURAL, S/N, QUADRA AREA LOTE 09, AREA RURAL DE ABADIA DE GOIAS', 'ABADIA DE GOIAS', 'GO', '75328899',
       '(62) 98419-1883', 'fiscal@metalvalle.com.br', '6dabab07-cf65-4d0a-8c21-423e05429596'
where not exists (select 1 from public.clientes where documento = '42401706000105' and excluido_em is null);

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"6dabab07-cf65-4d0a-8c21-423e05429596","role":"authenticated"}',true);

create temp table fab on commit drop as
select d.chave, round(((t.preco_com_ipi * d.mm / 1000.0) + (f.preco_com_ipi + round(3.14 * d.dn * 0.285, 4)) * 2) * 1.05, 4) custo
from (values ('TUBO TFL.10/16 80 330', 80, 330, 'FLANGE-AVULSO FA.10/16/25/40_SP 80'),
             ('TUBO TFL.10/16 80 3660', 80, 3660, 'FLANGE-AVULSO FA.10/16/25/40_SP 80'),
             ('TUBO TFL.10/16 150 224', 150, 224, 'FLANGE-AVULSO FA.10/16_SP 150'),
             ('TUBO TFL.10/16 150 3000', 150, 3000, 'FLANGE-AVULSO FA.10/16_SP 150'),
             ('TUBO TFL.10/16 100 330', 100, 330, 'FLANGE-AVULSO FA.10/16_SP 100'),
             ('TUBO TFL.10/16 100 3660', 100, 3660, 'FLANGE-AVULSO FA.10/16_SP 100'),
             ('TUBO TFL.10 200 224', 200, 224, 'FLANGE-AVULSO FA.10_SP 200'),
             ('TUBO TFL.10 200 3000', 200, 3000, 'FLANGE-AVULSO FA.10_SP 200')) d(chave, dn, mm, fa)
join public.precos_vigentes t on t.marca = 'PAM' and t.modalidade = 'CIF' and t.descricao = 'TUBO TK9JGSAZ ' || d.dn || ' 6000'
join public.precos_vigentes f on f.marca = 'PAM' and f.modalidade = 'CIF' and f.descricao = d.fa;

create temp table spec (ord int, tipo text, chave text, qtd numeric) on commit drop;
insert into spec values
 (1,'F','TUBO TFL.10/16 80 330',1),(2,'F','TUBO TFL.10/16 80 3660',1),(3,'F','TUBO TFL.10/16 150 224',1),
 (4,'F','TUBO TFL.10/16 150 3000',1),(5,'E','341515',2),(6,'E','333901',1),
 (7,'F','TUBO TFL.10/16 100 330',1),(8,'F','TUBO TFL.10/16 100 3660',1),(9,'F','TUBO TFL.10 200 224',1),
 (10,'F','TUBO TFL.10 200 3000',1),(11,'E','333976',2),(12,'E','334192',1);

create temp table novo on commit drop as
select public.criar_orcamento((select id from public.clientes where documento = '42401706000105' and excluido_em is null)) id;
update public.orcamentos set obra = 'RESERVATÓRIOS 50 M³ E 100 M³ (ENTRADA E EXTRAVASOR)' where id = (select id from novo);

insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega)
select (select id from novo), s.ord, x.origem, x.marca, x.codigo, x.produto_id, x.descricao,
       case when x.descricao ~ '^(TOCO|TUBO TF)' then 'FF' else 'FFD' end, 'ÁGUA', x.unidade, s.qtd, x.custo, x.ipi, 1, 0, x.entrega
  from spec s
  cross join lateral (
    select 'ESTOQUE' origem, null::text marca, p.codigo, p.id produto_id, e.descricao, e.unidade, e.valor_unitario custo,
           coalesce(p.aliquota_ipi, 0.0325) ipi, case when e.saldo >= s.qtd then 'IMEDIATO' else '15' end entrega
      from public.produtos p join public.estoque_valorizado e on e.id = p.id
     where s.tipo = 'E' and p.codigo = s.chave and p.excluido_em is null
    union all
    select 'FABRICADO', 'MT', null, null, s.chave || case when s.chave ~ ' 224$' then ' L=0,224 M' else '' end, 'UN', f.custo, 0.0325, '15' from fab f where s.tipo = 'F' and f.chave = s.chave
  ) x;
commit;
