-- JÁ APLICADO em 18/12/2026: anéis JGS que vieram com os tubos da compra nº 27 (PAM), 1 por barra de 6 m (Victor, 18/12/2026:
-- "vem 1 pra cada tubo com sua especifica pra sua dn"). Barras = metros ÷ 6: água 150 (100), 200 (12), 250 (5), 300 (16), 600 (6);
-- esgoto 100 (50), 150 (60), 200 (20), 300 (11). Marca CBI (anel JGS fica todo na CBI).
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, documento)
select p.id, (select id from public.marcas where nome='CBI'), 'ENTRADA', x.q,
       'Compra nº 27 — PAM (anéis JGS que acompanham os tubos, 1 por barra)', 'NF 318659, NF 318660, NF 318661, NF 318655, NF 318657'
  from (values ('300627',50),('300628',160),('300629',32),('300630',5),('300631',27),('ANELJGS-0429',6)) x(c,q)
  join public.produtos p on p.codigo=x.c and p.excluido_em is null;
