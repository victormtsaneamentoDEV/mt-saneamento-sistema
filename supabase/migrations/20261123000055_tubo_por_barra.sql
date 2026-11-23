-- Tubos ponta-bolsa no estoque contados por barra (UN), mas a PAM tabela o tubo por metro ("TUBO TK9JGSAZ 100 6000",
-- unidade M). Victor, 23/11/2026: "deixa por unidade msm". Então:
--  * custo do estoque pela tabela = preço do metro × comprimento da barra (6000 mm → 6 M) quando o produto é UN e a
--    linha da tabela é M (senão a tela da tabela "atualizaria" a barra para o preço de 1 metro);
--  * esses tubos não entram sozinhos no pedido de compra PAM (a PAM vende por metro; pedir à mão).

create or replace function public.preco_tabela_na_unidade(preco numeric, unidade_tabela text, descricao text, unidade_produto text)
returns numeric language sql immutable set search_path = public as $$
  select case
    when unidade_tabela = 'M' and unidade_produto <> 'M' and descricao ~ '^TUBO .* [0-9]+ [0-9]{4,5}$'
      then preco * (substring(descricao from ' ([0-9]{4,5})$')::numeric / 1000)
    else preco end
$$;

create or replace function public.custos_pela_tabela(tabela bigint)
 returns table(produto_id uuid, produto text, codigo text, descricao_tabela text, custo_atual numeric, custo_novo numeric)
 language sql stable set search_path to 'public'
as $function$
  select p.id, p.descricao, i.codigo, i.descricao, cv.custo_com_ipi, n.custo
    from public.tabelas_preco t
    join public.tabelas_preco_itens i on i.tabela_id = t.id
    join public.produtos p on p.codigo_sap = i.codigo and p.ativo and p.excluido_em is null
    cross join lateral (select round(public.preco_tabela_na_unidade(i.preco_com_ipi, i.unidade, i.descricao, p.unidade), 4) custo) n
    left join public.custos_vigentes cv on cv.produto_id = p.id and cv.marca_id is null
   where t.id = tabela and t.modalidade = 'CIF'
     and i.preco_com_ipi > 0 and i.descricao not like '@%'
     and (cv.custo_com_ipi is null or abs(cv.custo_com_ipi - n.custo) >= 0.01)  -- centavo a menos não conta
   order by p.descricao
$function$;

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
     and not (i.unidade = 'M' and e.unidade <> 'M')  -- tubo por barra: PAM vende por metro, pedir à mão
     and (e.status in ('REPOR', 'NEGATIVO')
          or (e.status = 'ZERADO' and exists (select 1 from public.movimentos m where m.produto_id = e.id)))
     and e.saldo + coalesce(a.a_caminho, 0) <= e.estoque_minimo
   order by e.descricao collate public.alfanumerica
$$;

notify pgrst, 'reload schema';
