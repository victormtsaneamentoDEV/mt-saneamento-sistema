-- Correções de cadastro (Victor, 11/11/2026: "pode juntar os duplicados e fazer qualquer correção").
-- Saldos mexem só por LANÇAMENTO de ajuste (com motivo, no histórico) — nada de apagar movimento.
--  1) ULTTRALINK TIPO "C" (52, lista principal) × ULTRALINK TIPO C (52, contagem por marca): o MESMO estoque contado duas vezes
--     na importação → zera o duplicado (ajuste de saída de 52) e desativa; fica "ULTRALINK TIPO C" com 52.
--  2) REDUÇÃO EXCÊNTRICA 150X85 (2) é o 150X80 digitado errado (não existe 150×85 na PAM) → passa os 2 para o 150X80 (29 → 31) e desativa.
--  3) CURVA C22 FF DN 250 e DN 300 da lista principal: cadastros vazios (o saldo está no outro) → desativa.
--  4) ~150 cadastros vazios do modelo do AppSheet ("VALVULA EURO -DN", "FLAP - DN"…): sem DN, saldo, movimento ou uso → desativa.
--  5) "VALVULA EURO -DN 100" existia 3 vezes (Euro 21, 23 e 25) com o mesmo nome → nome passa a dizer o modelo ("VALVULA EURO 23 - DN 100").
begin;
create temp table _resp as select id from public.perfis where nome ilike 'Victor Monteiro%' limit 1;

-- 1) Ultralink C contado em dobro.
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id, responsavel_legado)
select p.id, s.marca_id, 'AJUSTE_SAIDA', s.saldo,
       'Cadastro duplicado: mesmo estoque contado duas vezes na importação (o saldo certo fica em "ULTRALINK TIPO C")',
       (select id from _resp), 'Correção de cadastro 11/11/2026'
from public.produtos p join public.saldos_marca s on s.produto_id = p.id and s.saldo > 0
where p.codigo = 'ULTRALIN-0013';
update public.produtos set ativo = false where codigo = 'ULTRALIN-0013';

-- 2) Redução excêntrica 150X85 → 150X80.
with g as (select extensions.gen_random_uuid() grupo),
s as (select p.id, s.marca_id, s.saldo from public.produtos p join public.saldos_marca s on s.produto_id = p.id and s.saldo > 0 where p.codigo = 'a8f55bf4')
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id, responsavel_legado, grupo)
select s.id, s.marca_id, 'AJUSTE_SAIDA'::public.tipo_movimento, s.saldo, 'Cadastro duplicado: 150X85 não existe (é o 150X80) — saldo passado para o 150X80', (select id from _resp), 'Correção de cadastro 11/11/2026', g.grupo from s, g
union all
select (select id from public.produtos where codigo = 'cad2ba9d'), s.marca_id, 'AJUSTE_ENTRADA'::public.tipo_movimento, s.saldo, 'Junção do cadastro duplicado "150X85" (digitado errado)', (select id from _resp), 'Correção de cadastro 11/11/2026', g.grupo from s, g;
update public.produtos set ativo = false where codigo = 'a8f55bf4';

-- 3) Curvas C22 FF DN 250/300 vazias da lista principal.
update public.produtos set ativo = false
where codigo in ('CURVAC2-0309', 'CURVAC2-0310')
  and not exists (select 1 from public.saldos_marca s where s.produto_id = produtos.id and s.saldo <> 0);

-- 4) Cadastros vazios do modelo ("… - DN" sem número).
create temp table _vazios as
select p.id, p.descricao from public.produtos p
where p.ativo and p.dn is null and p.descricao ~ '-\s*DN\s*$'
  and not exists (select 1 from public.movimentos m where m.produto_id = p.id)
  and not exists (select 1 from public.orcamento_itens i where i.produto_id = p.id)
  and not exists (select 1 from public.pedido_itens i where i.produto_id = p.id)
  and not exists (select 1 from public.custos c where c.produto_id = p.id);
update public.produtos set ativo = false where id in (select id from _vazios);

-- 5) Válvulas Euro com o mesmo nome em modelos diferentes.
update public.produtos p
set descricao = format('VALVULA EURO %s - DN %s', substring(k.nome from 'EURO (\d+)'), p.dn)
from public.categorias k
where k.id = p.categoria_id and k.nome ~ '^VALVULA EURO \d+$' and p.dn is not null and p.descricao ~* '^VALVULA EURO\s*-\s*DN';

select json_build_object(
  'vazios_desativados', (select count(*) from _vazios),
  'ultralink_c', (select json_agg(json_build_object('desc', e.descricao, 'saldo', e.saldo, 'ativo', p.ativo)) from public.estoque_produtos e join public.produtos p on p.id = e.id where p.codigo in ('ULTRALIN-0013', '8acd1daf')),
  'reducao_150x80', (select saldo from public.estoque_produtos where codigo = 'cad2ba9d'),
  'euros', (select json_agg(descricao order by descricao) from public.produtos where descricao like 'VALVULA EURO __ - DN 100'),
  'ativos', (select count(*) from public.produtos where ativo),
  'valor_estoque', (select round(sum(e.valor_total), 2) from public.estoque_valorizado e join public.produtos p on p.id = e.id where p.ativo));
commit;
