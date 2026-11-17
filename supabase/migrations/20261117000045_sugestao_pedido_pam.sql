-- Itens que estão acabando, para o pedido de compra PAM (Victor, 17/11/2026: "se um item estiver acabando no estoque
-- ele já aparece automático nessa planilha"). Produto ativo com código SAP da tabela PAM CIF vigente e:
--   saldo ≤ mínimo (REPOR/NEGATIVO) ou zerado que já teve movimento (acabou),
--   descontando o que já está a caminho (compras abertas): se saldo + a caminho > mínimo, não precisa pedir.

create or replace function public.sugestao_pedido_pam()
returns table (produto_id uuid, codigo text, codigo_sap text, descricao text, unidade text, pn text,
               saldo numeric, estoque_minimo numeric, a_caminho numeric, figura text, preco_tabela numeric)
language sql stable security invoker set search_path = public as $$
  with tab as (
    select t.id from public.tabelas_preco t
     where t.marca_id = 1 and t.modalidade = 'CIF'
     order by t.emitida_em desc, t.id desc limit 1
  )
  select e.id, e.codigo, p.codigo_sap, e.descricao, e.unidade, e.pn, e.saldo, e.estoque_minimo,
         coalesce(a.a_caminho, 0), i.figura, i.preco_com_ipi
    from public.estoque_valorizado e
    join public.produtos p on p.id = e.id
    join public.tabelas_preco_itens i on i.tabela_id = (select id from tab) and i.codigo = p.codigo_sap
    left join public.compras_a_caminho a on a.produto_id = e.id
   where e.ativo
     and (e.status in ('REPOR', 'NEGATIVO')
          or (e.status = 'ZERADO' and exists (select 1 from public.movimentos m where m.produto_id = e.id)))
     and e.saldo + coalesce(a.a_caminho, 0) <= e.estoque_minimo
   order by e.descricao collate public.alfanumerica
$$;
revoke execute on function public.sugestao_pedido_pam() from public, anon;
grant execute on function public.sugestao_pedido_pam() to authenticated;

notify pgrst, 'reload schema';
