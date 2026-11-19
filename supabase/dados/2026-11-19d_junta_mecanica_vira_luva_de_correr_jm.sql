-- JÁ APLICADO em 19/11/2026. Não rodar de novo.
-- Victor: "luva de correr JM é a mesma de junta mecânica. Junte as junta mecânica na luva de correr JM".
-- DN com luva de correr JM cadastrada (pedido 032, código PAM): o saldo de cada marca da junta passa para a luva
-- (ajuste de saída na junta + ajuste de entrada na luva, mesma marca, mesmo grupo) e a junta fica inativa; os apelidos
-- (planilha do Leandro) passam para a luva. DN 350, 450 e 800 (sem luva): a junta vira "LUVA DE CORRER JM DN …" (DN 350 e
-- 450 com o código PAM CLCRJM_SP e custo da tabela; DN 800 não tem na PAM). Anel de junta mecânica e contra-flange JM: não mudam.
begin;
create temp table par on commit drop as
select j.id jid, j.dn, j.descricao jdesc, l.id lid, l.descricao ldesc
  from public.produtos j
  join public.categorias cj on cj.id = j.categoria_id and cj.nome = 'JUNTA MECÂNICA'
  left join public.produtos l on l.dn = j.dn and l.ativo and l.excluido_em is null
       and l.categoria_id = (select id from public.categorias where nome = 'LUVA DE CORRER JM')
 where j.ativo and j.excluido_em is null;
do $$ begin
  if (select count(*) from par) <> 15 then raise exception 'esperava 15 juntas, achou %', (select count(*) from par); end if;
  if (select count(*) from par where lid is null) <> 3 then raise exception 'esperava 3 sem luva'; end if;
  if exists (select 1 from public.reservas r join par on par.jid = r.produto_id where r.status = 'ATIVA') then raise exception 'junta com reserva'; end if;
end $$;

insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id, grupo)
select x.produto_id, x.marca_id, x.tipo::public.tipo_movimento, x.qtd, x.motivo, 'e7c76f8e-9885-429a-bd17-a3761c36b594', 'b6c2e7a1-3f4d-4b8e-9a51-7d20c19e4f63'::uuid
  from (
    select p.jid produto_id, s.marca_id, case when s.saldo > 0 then 'AJUSTE_SAIDA' else 'AJUSTE_ENTRADA' end tipo, abs(s.saldo) qtd,
           format('Junta mecânica = luva de correr JM (mesma peça): saldo passou para %s (Victor, 19/11/2026)', p.ldesc) motivo
      from par p join public.saldos_marca s on s.produto_id = p.jid and s.saldo <> 0 where p.lid is not null
    union all
    select p.lid, s.marca_id, case when s.saldo > 0 then 'AJUSTE_ENTRADA' else 'AJUSTE_SAIDA' end, abs(s.saldo),
           format('Junta mecânica = luva de correr JM (mesma peça): saldo veio de %s (Victor, 19/11/2026)', p.jdesc)
      from par p join public.saldos_marca s on s.produto_id = p.jid and s.saldo <> 0 where p.lid is not null
  ) x;

update public.produtos l set apelidos = array(select distinct a from unnest(coalesce(l.apelidos, '{}') || coalesce(j.apelidos, '{}')) a)
  from par p join public.produtos j on j.id = p.jid where l.id = p.lid;
update public.produtos j set ativo = false, apelidos = '{}' from par p where j.id = p.jid and p.lid is not null;

update public.produtos j set descricao = 'LUVA DE CORRER JM DN ' || p.dn,
       categoria_id = (select id from public.categorias where nome = 'LUVA DE CORRER JM')
  from par p where j.id = p.jid and p.lid is null;
update public.produtos set codigo_sap = '341798' where id = (select jid from par where lid is null and dn = 350);
update public.produtos set codigo_sap = '342488' where id = (select jid from par where lid is null and dn = 450);
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select p.id, null, i.preco_com_ipi, 'PAM tabela CIF 001-002 (01/09/2026) — ' || i.descricao || ', cód. ' || i.codigo,
       'e7c76f8e-9885-429a-bd17-a3761c36b594', 'TABELA-7:' || i.codigo || ':' || left(p.id::text, 8)
  from public.produtos p join public.tabelas_preco_itens i on i.tabela_id = 7 and i.codigo = p.codigo_sap
 where p.id in (select jid from par where lid is null and dn in (350, 450));

select json_build_object(
  'luvas', (select json_agg(json_build_object('cod', p.codigo, 'desc', p.descricao, 'saldo', (select json_object_agg(m.nome, s.saldo) from public.saldos_marca s join public.marcas m on m.id = s.marca_id where s.produto_id = p.id and s.saldo <> 0)) order by p.dn)
              from public.produtos p where p.ativo and p.categoria_id = (select id from public.categorias where nome = 'LUVA DE CORRER JM')),
  'juntas_ativas', (select count(*) from public.produtos p join public.categorias c on c.id = p.categoria_id where c.nome = 'JUNTA MECÂNICA' and p.ativo),
  'saldo_juntas_inativas', (select coalesce(sum(s.saldo), 0) from public.saldos_marca s join par on par.jid = s.produto_id where par.lid is not null)) r;
commit;
