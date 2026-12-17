-- XML das NFs guardado no pedido de compra (Victor, 17/12/2026: "quero que fique só salvo nesse pedido de compra… a
-- quantidade que chegou eu marco manualmente; as empresas mandam a nota toda misturada"). Não preenche itens.
create table public.compra_notas (
  id bigint generated always as identity primary key,
  compra_id bigint not null references public.compras(id) on delete cascade,
  numero text not null,
  chave text not null,
  fornecedor text,
  valor numeric(14,2),
  emitida_em timestamptz,
  xml text not null,
  criado_em timestamptz not null default now(),
  criado_por uuid default auth.uid(),
  unique (compra_id, chave)
);
alter table public.compra_notas enable row level security;
create policy compra_notas_ver on public.compra_notas for select to authenticated
  using (public.tem_papel('admin', 'gerente', 'estoque'));
revoke all on public.compra_notas from anon;

create or replace function public.anexar_nota_compra(compra bigint, nota jsonb)
returns bigint language plpgsql security definer set search_path to 'public' as $$
declare novo bigint;
begin
  if not public.tem_papel('admin', 'gerente', 'estoque') then
    raise exception 'Só Admin, Gerente ou Estoque anexam notas.' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from public.compras where id = compra and status <> 'CANCELADA') then
    raise exception 'Compra não encontrada ou cancelada.' using errcode = 'invalid_parameter_value';
  end if;
  if exists (select 1 from public.compra_notas where compra_id = compra and chave = nota ->> 'chave') then
    raise exception 'A NF % já está anexada nesta compra.', nota ->> 'numero' using errcode = 'unique_violation';
  end if;
  insert into public.compra_notas (compra_id, numero, chave, fornecedor, valor, emitida_em, xml)
  values (compra, nota ->> 'numero', nota ->> 'chave', nota ->> 'fornecedor', (nota ->> 'valor')::numeric,
          (nota ->> 'emitida_em')::timestamptz, nota ->> 'xml')
  returning id into novo;
  return novo;
end $$;

create or replace function public.remover_nota_compra(nota bigint)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.tem_papel('admin', 'gerente', 'estoque') then
    raise exception 'Só Admin, Gerente ou Estoque removem notas.' using errcode = 'insufficient_privilege';
  end if;
  delete from public.compra_notas where id = nota;
end $$;

revoke execute on function public.anexar_nota_compra(bigint, jsonb) from public, anon;
revoke execute on function public.remover_nota_compra(bigint) from public, anon;
grant execute on function public.anexar_nota_compra(bigint, jsonb) to authenticated;
grant execute on function public.remover_nota_compra(bigint) to authenticated;
