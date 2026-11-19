-- JÁ APLICADO em 19/11/2026. Não rodar de novo.
-- Victor: "tira a categoria junta mecânica do sistema". Só sobravam nela as 12 juntas antigas, inativas e com saldo 0
-- (o saldo foi para as luvas de correr JM em 2026-11-19d); elas vão para a categoria LUVA DE CORRER JM (mesma peça,
-- histórico preservado) e a categoria é apagada. "ANEL DE JUNTA MECANICA" é outra categoria e fica.
begin;
do $$ begin
  if exists (select 1 from public.produtos p join public.categorias c on c.id = p.categoria_id
              where c.nome = 'JUNTA MECÂNICA' and (p.ativo or exists (select 1 from public.saldos_marca s where s.produto_id = p.id and s.saldo <> 0)))
    then raise exception 'há junta ativa ou com saldo'; end if;
  if exists (select 1 from public.inventarios i join public.categorias c on c.id = i.categoria_id where c.nome = 'JUNTA MECÂNICA')
    then raise exception 'há inventário nessa categoria'; end if;
end $$;
update public.produtos set categoria_id = (select id from public.categorias where nome = 'LUVA DE CORRER JM')
 where categoria_id = (select id from public.categorias where nome = 'JUNTA MECÂNICA');
delete from public.categorias where nome = 'JUNTA MECÂNICA';
select json_agg(nome order by nome) from public.categorias where nome ~* 'junta|luva de correr';
commit;
