-- JÁ APLICADO em 07/12/2026 (Victor mandou a lista: "faça essa proposta… quero ver se os valores vão bater").
-- Orçamento 519 (nº 7 do Victor Monteiro), sem cliente. Tabela PAM CIF, versão pintada, margem por grupo (conexões 1,55).
-- "TE TJGSF DN 50" lido como 150×50; kit de acessórios = KITACESSFLANGE-ABMF.10/16 (alma metálica).
begin;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
set local role authenticated;
select set_config('mt.novo', public.criar_orcamento(null)::text, true);
insert into orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, descricao, material, aplicacao, unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, desconto, entrega)
select current_setting('mt.novo')::bigint, v.ord, 'TABELA', 'PAM', p.codigo, p.descricao, 'FFD', 'ÁGUA', 'UN', v.q, p.preco_com_ipi, p.ipi, 1, 0, '15'
from (values (1,'E305680-05',1),(2,'E328895-01',3),(3,'E318032-07',7),(4,'E328896-01',6),(5,'E336234-03',3)) v(ord,c,q)
join precos_vigentes p on p.codigo=v.c and p.marca='PAM' and p.modalidade::text='CIF';
commit;

-- Depois (Victor mandou os valores de referência: "os valores têm que bater"): preços e prazos da lista dele
-- (total R$ 6.697). Só o multiplicador muda; o anterior fica em multiplicador_antes_ajuste ("Voltar ao começo").
begin;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
set local role authenticated;
update orcamento_itens i set multiplicador_antes_ajuste = coalesce(i.multiplicador_antes_ajuste, i.multiplicador),
  multiplicador = round(v.p * (1 - i.encargos) / i.custo_com_ipi - 0.000000005, 8),
  entrega = v.e
from (values (1,928,'25'),(2,94,'IMEDIATO'),(3,435,'25'),(4,150,'IMEDIATO'),(5,514,'IMEDIATO')) v(o,p,e) where i.orcamento_id=519 and i.ordem=v.o;
commit;
