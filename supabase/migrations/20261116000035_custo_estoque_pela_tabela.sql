-- Custo do estoque pela tabela de preço (Victor, 16/11/2026: "sempre mantenha os valores da planilha atualizada").
--
-- O produto guarda o código PAM em `codigo_sap`. Ao importar uma tabela CIF nova, a tela da tabela mostra os
-- produtos cujo código está na tabela com preço diferente do custo atual, e o Admin grava todos de uma vez.
-- O custo antigo continua no histórico (`custos` não se altera nem se apaga).

-- 1) Código PAM nos produtos ativos que já estão com custo da tabela PAM (vem do texto da fonte: "cód. 306069").
update public.produtos p
   set codigo_sap = x.cod
  from (
    select cv.produto_id, substring(cv.fonte from 'cód\. (?:SAP )?([A-Z0-9-]+)') cod
      from public.custos_vigentes cv
     where cv.marca_id is null and cv.fonte like 'PAM tabela CIF%'
  ) x
 where x.produto_id = p.id and p.ativo and p.excluido_em is null and p.codigo_sap is null and x.cod is not null;

-- 2) Prévia: produtos cujo custo muda com esta tabela.
create or replace function public.custos_pela_tabela(tabela bigint)
returns table (produto_id uuid, produto text, codigo text, descricao_tabela text, custo_atual numeric, custo_novo numeric)
language sql stable security invoker set search_path = public as $$
  select p.id, p.descricao, i.codigo, i.descricao, cv.custo_com_ipi, round(i.preco_com_ipi, 4)
    from public.tabelas_preco t
    join public.tabelas_preco_itens i on i.tabela_id = t.id
    join public.produtos p on p.codigo_sap = i.codigo and p.ativo and p.excluido_em is null
    left join public.custos_vigentes cv on cv.produto_id = p.id and cv.marca_id is null
   where t.id = tabela and t.modalidade = 'CIF'
     and i.preco_com_ipi > 0 and i.descricao not like '@%'
     and (cv.custo_com_ipi is null or abs(cv.custo_com_ipi - round(i.preco_com_ipi, 4)) >= 0.01)  -- centavo a menos não conta
   order by p.descricao
$$;
revoke execute on function public.custos_pela_tabela(bigint) from public, anon;
grant execute on function public.custos_pela_tabela(bigint) to authenticated;

-- 3) Gravar: só o Admin (o mesmo que importa a tabela). Devolve quantos custos mudaram.
create or replace function public.aplicar_custos_tabela(tabela bigint)
returns integer
language plpgsql security invoker set search_path = public as $$
declare
  t public.tabelas_preco;
  n integer;
begin
  if not public.tem_papel('admin') then
    raise exception 'Só o Admin atualiza o custo do estoque pela tabela.' using errcode = 'insufficient_privilege';
  end if;
  select * into t from public.tabelas_preco where id = tabela;
  if not found or t.modalidade <> 'CIF' then
    raise exception 'Só tabela CIF atualiza o custo do estoque.' using errcode = 'invalid_parameter_value';
  end if;
  if not exists (select 1 from public.tabelas_vigentes v where v.id = tabela) then
    raise exception 'Só a tabela vigente (a mais nova) atualiza o custo do estoque.' using errcode = 'invalid_parameter_value';
  end if;
  insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, origem_id)
  select c.produto_id, null, c.custo_novo,
         format('%s tabela CIF %s(%s) — %s, cód. %s',
                (select m.nome from public.marcas m where m.id = t.marca_id),
                coalesce(nullif(t.registro, '') || ' ', ''), to_char(t.emitida_em, 'DD/MM/YYYY'), c.descricao_tabela, c.codigo),
         format('TABELA-%s:%s:%s', t.id, c.codigo, left(c.produto_id::text, 8))
    from public.custos_pela_tabela(tabela) c
  on conflict (origem_id) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.aplicar_custos_tabela(bigint) from public, anon;
grant execute on function public.aplicar_custos_tabela(bigint) to authenticated;

notify pgrst, 'reload schema';
