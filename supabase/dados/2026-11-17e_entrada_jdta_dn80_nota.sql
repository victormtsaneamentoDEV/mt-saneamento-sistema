-- JÁ APLICADO em 17/11/2026 (1 entrada, 20 peças). Não rodar de novo.
-- Entrada de 20 JDTA DN 80 PN 10/16 (335955), marca PAM, pela nota de compra PAM que o Victor mandou (17/11/2026).
-- A nota veio com o código 335956 (DN 100); o Victor confirmou que é DN 80. Não havia compra "a caminho" com esse item.
begin;
do $$ begin
  if exists (select 1 from public.movimentos m join public.produtos p on p.id = m.produto_id
              where p.codigo = '335955' and m.motivo like 'Compra PAM — nota com 20 JDTA DN 80%') then
    raise exception 'entrada já lançada';
  end if;
end $$;
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, documento, usuario_id)
select p.id, (select id from public.marcas where nome = 'PAM'), 'ENTRADA', 20,
       'Compra PAM — nota com 20 JDTA DN 80 (veio com o código 335956 da DN 100)', 'NF PAM (Targets Transportes)',
       'e7c76f8e-9885-429a-bd17-a3761c36b594'
  from public.produtos p where p.codigo = '335955' and p.excluido_em is null;
select json_agg(x) from (select (select nome from public.marcas m where m.id = s.marca_id) marca, s.saldo
  from public.saldos_marca s join public.produtos p on p.id = s.produto_id where p.codigo = '335955') x;
commit;
