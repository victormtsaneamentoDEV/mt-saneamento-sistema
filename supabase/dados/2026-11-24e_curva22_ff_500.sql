-- JÁ APLICADO em 24/11/2026. Não rodar de novo.
-- Victor: "coloca curva c22 ff dn 500 1 peça no sistema" (estava em revisão sem saldo; saiu sozinha com o lançamento).
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id)
select p.id, 1, (case when exists (select 1 from public.movimentos m where m.produto_id = p.id) then 'AJUSTE_ENTRADA' else 'INICIAL' end)::tipo_movimento, 1,
       'Victor 24/11/2026: +1 curva C22 FF DN 500 (saldo)', 'e7c76f8e-9885-429a-bd17-a3761c36b594'
  from public.produtos p where p.codigo = '306141';
