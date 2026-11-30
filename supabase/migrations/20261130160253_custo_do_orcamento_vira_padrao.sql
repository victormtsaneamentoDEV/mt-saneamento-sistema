-- JÁ APLICADA no banco em 30/11/2026 (arquivo criado depois, com o texto registrado em supabase_migrations).
-- Produto sem custo cadastrado: o primeiro custo informado num item de orçamento vira o custo padrão.
-- Não sobrescreve custo que já existe (desconto/ajuste do vendedor não mexe no padrão).
create or replace function public.custo_padrao_pelo_orcamento()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  num bigint;
  quem text;
begin
  if coalesce(current_setting('mt.copiando_versao', true), '') = '1' then
    return null;
  end if;
  if new.produto_id is null or coalesce(new.custo_com_ipi, 0) <= 0 then
    return null;
  end if;
  if exists (select 1 from public.custos c where c.produto_id = new.produto_id) then
    return null;
  end if;

  select o.numero into num from public.orcamentos o where o.id = new.orcamento_id;
  select p.nome into quem from public.perfis p where p.id = auth.uid();

  insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, origem_id, usuario_id)
  values (new.produto_id, null, new.custo_com_ipi,
          format('Informado no orçamento nº %s%s', coalesce(num::text, new.orcamento_id::text),
                 case when quem is not null then ' por ' || quem else '' end),
          format('ORC-ITEM:%s', new.id), auth.uid())
  on conflict (origem_id) do nothing;
  return null;
end;
$$;

revoke execute on function public.custo_padrao_pelo_orcamento() from public, anon, authenticated;

create trigger trg_orcamento_itens_custo_padrao
after insert or update of custo_com_ipi, produto_id on public.orcamento_itens
for each row execute function public.custo_padrao_pelo_orcamento();

-- Para a tela do orçamento saber quais produtos ainda não têm custo (e mostrar o aviso).
create or replace view public.produtos_sem_custo with (security_invoker = true) as
select p.id, p.codigo, p.descricao, p.unidade
from public.produtos p
where p.ativo and p.excluido_em is null
  and not exists (select 1 from public.custos c where c.produto_id = p.id);
