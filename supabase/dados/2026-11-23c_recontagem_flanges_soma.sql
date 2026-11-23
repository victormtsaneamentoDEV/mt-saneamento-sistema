-- JÁ APLICADO em 23/11/2026. Não rodar de novo.
-- Folha de recontagem das flanges avulsas PN 10 (Victor, 23/11/2026): "soma" → as quantidades da folha foram
-- SOMADAS ao saldo (AJUSTE_ENTRADA). DN 100 = 8+10+45 = 63 e DN 300 = 3+2+9+21+51 = 86 (leitura da folha).
-- Marca: a que já tinha o saldo (DN 80 ANGOLINI); DN 100 tinha PAM e ANGOLINI → lançado na PAM. 350 SF e 700 em branco.
begin;
create temp table fl (codigo text, marca int, qtd numeric) on commit drop;
insert into fl values ('337767', 2, 200), ('337768', 1, 63), ('337770', 1, 326), ('337772', 1, 29), ('337775', 1, 28),
  ('337779', 1, 86), ('337782', 1, 1), ('337785', 1, 104), ('337792', 1, 136), ('337795', 1, 71);
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id, grupo)
select p.id, f.marca, 'AJUSTE_ENTRADA', f.qtd, 'Recontagem 23/11/2026 (folha do Victor: flanges, somar ao saldo)',
       'e7c76f8e-9885-429a-bd17-a3761c36b594', 'c2b7e4a9-6d3f-4f81-9a25-23e11b260002'::uuid
  from fl f join public.produtos p on p.codigo = f.codigo and p.excluido_em is null
 where not exists (select 1 from public.movimentos m where m.grupo = 'c2b7e4a9-6d3f-4f81-9a25-23e11b260002'::uuid);
select json_agg(x order by x.dn) from (select p.dn, p.codigo, f.qtd somado,
  (select string_agg(m.nome || '=' || s.saldo::int, ', ') from public.saldos_marca s join public.marcas m on m.id = s.marca_id
    where s.produto_id = p.id and s.saldo <> 0) saldos
  from fl f join public.produtos p on p.codigo = f.codigo) x;
commit;
