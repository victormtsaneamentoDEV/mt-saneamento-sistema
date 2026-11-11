-- Mais correções (Victor, 11/11/2026: "fazer qualquer correção").
--  1) Reduções PN 25 200×150 estavam com o custo da PN 10 (o AppSheet trocou): passam ao custo PAM CIF vigente da PN 25.
--  2) CURVA C45 FF DN 80: total certo (inicial 2 "sem marca" − saída 2 lançada em "PAM" = 0), mas ficou −2 na PAM e +2 sem marca.
--     Transferência de marca (sem marca → PAM) zera as duas; o total continua 0.
begin;
with m(codigo, pam) as (values
  ('d934d186', 'REDUÇÃO-FLS RFF.25 200 150'),
  ('c9747b9d', 'REDUÇÃO-EXC-FLS REFF.25 200 150'))
insert into public.custos (produto_id, custo_com_ipi, fonte, origem_id)
select p.id, v.preco_com_ipi, format('PAM tabela CIF 001-002 (01/09/2026) — %s, cód. %s (correção: estava com o custo da PN 10)', v.descricao, v.codigo),
       format('PAM-CIF-001-002:%s:%s', v.codigo, p.codigo)
from m join public.produtos p on p.codigo = m.codigo
join public.precos_vigentes v on v.marca = 'PAM' and v.modalidade = 'CIF' and v.descricao = m.pam;

with g as (select extensions.gen_random_uuid() grupo),
p as (select id from public.produtos where descricao = 'CURVA C45 FF- DN 80' and ativo),
resp as (select id from public.perfis where nome ilike 'Victor Monteiro%' limit 1)
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id, responsavel_legado, grupo)
select p.id, (select id from public.marcas where nome = 'SEM MARCA'), 'TRANSF_SAIDA'::public.tipo_movimento, 2,
       'Correção de marca: a saída de 05/11 foi lançada na PAM, o estoque estava "sem marca"', (select id from resp), 'Correção de cadastro 11/11/2026', g.grupo from p, g
union all
select p.id, (select id from public.marcas where nome = 'PAM'), 'TRANSF_ENTRADA'::public.tipo_movimento, 2,
       'Correção de marca: a saída de 05/11 foi lançada na PAM, o estoque estava "sem marca"', (select id from resp), 'Correção de cadastro 11/11/2026', g.grupo from p, g;

select json_build_object(
  'pn25', (select json_agg(json_build_object('desc', e.descricao, 'custo', e.valor_unitario)) from public.estoque_valorizado e where e.codigo in ('d934d186', 'c9747b9d')),
  'curva_c45_80', (select json_object_agg(mk.nome, s.saldo) from public.saldos_marca s join public.marcas mk on mk.id = s.marca_id join public.produtos p on p.id = s.produto_id where p.descricao = 'CURVA C45 FF- DN 80'),
  'negativos', (select count(*) from public.saldos_marca where saldo < 0),
  'valor_estoque', (select round(sum(e.valor_total), 2) from public.estoque_valorizado e join public.produtos p on p.id = e.id where p.ativo));
commit;
