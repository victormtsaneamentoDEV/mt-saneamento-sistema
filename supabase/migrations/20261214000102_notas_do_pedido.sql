-- Nota fiscal do pedido (Victor, 14/12/2026: "as meninas da logística geram a DANFE/XML para o cliente"; "pode ser o 1
-- por enquanto"): elas continuam emitindo no emissor de sempre e anexam no pedido o XML (e o PDF da DANFE). O sistema lê
-- o XML (nº, série, chave, emissão, valor, transportadora, CNPJ do destinatário), guarda os arquivos e preenche a NF e a
-- transportadora do pedido.
create table if not exists public.pedido_notas (
  id bigint generated always as identity primary key,
  pedido_id bigint not null references public.pedidos(id) on delete cascade,
  chave text not null unique check (chave ~ '^\d{44}$'),
  numero text not null,
  serie text,
  emitida_em timestamptz,
  valor numeric(14,2),
  transportadora text,
  destinatario_doc text,
  destinatario_nome text,
  xml_path text not null,
  pdf_path text,
  criado_por uuid default auth.uid() references auth.users(id),
  criado_em timestamptz not null default now()
);
create index if not exists pedido_notas_pedido on public.pedido_notas(pedido_id);
alter table public.pedido_notas enable row level security;

-- Vê quem vê o pedido (o RLS de pedidos vale dentro do exists).
drop policy if exists pedido_notas_ver on public.pedido_notas;
create policy pedido_notas_ver on public.pedido_notas for select to authenticated
  using (exists (select 1 from public.pedidos p where p.id = pedido_id));
drop policy if exists pedido_notas_apagar on public.pedido_notas;
create policy pedido_notas_apagar on public.pedido_notas for delete to authenticated
  using (public.tem_papel('admin', 'gerente', 'logistica'));
grant select, delete on public.pedido_notas to authenticated;

-- Gravação só pela função (confere o papel, grava a nota, preenche NF/transportadora do pedido e registra no histórico).
create or replace function public.registrar_nota_pedido(
  ped bigint, chave text, numero text, serie text, emitida_em timestamptz, valor numeric, transportadora text,
  destinatario_doc text, destinatario_nome text, xml_path text, pdf_path text
) returns bigint
language plpgsql security definer set search_path = public as $$
declare novo bigint; p public.pedidos;
begin
  if not public.tem_papel('admin', 'gerente', 'vendas', 'estoque', 'logistica') then
    raise exception 'Só Logística, Estoque, Vendas, Gerente e Admin anexam a nota.';
  end if;
  select * into p from public.pedidos where id = ped;
  if p.id is null then raise exception 'Pedido não encontrado.'; end if;
  if public.tem_papel('vendas') and not public.tem_papel('admin', 'gerente') and p.vendedor_id <> auth.uid() then
    raise exception 'Pedido de outro vendedor.';
  end if;
  if exists (select 1 from public.pedido_notas n where n.chave = registrar_nota_pedido.chave) then
    raise exception 'Esta nota (chave %) já está anexada.', registrar_nota_pedido.chave;
  end if;
  insert into public.pedido_notas (pedido_id, chave, numero, serie, emitida_em, valor, transportadora,
                                   destinatario_doc, destinatario_nome, xml_path, pdf_path)
  values (ped, chave, numero, serie, emitida_em, valor, nullif(trim(transportadora), ''),
          destinatario_doc, destinatario_nome, xml_path, pdf_path)
  returning id into novo;
  update public.pedidos
     set nota_fiscal = concat_ws(', ', nullif(trim(pedidos.nota_fiscal), ''), registrar_nota_pedido.numero),
         transportadora = coalesce(nullif(trim(pedidos.transportadora), ''), nullif(trim(registrar_nota_pedido.transportadora), '')),
         atualizado_em = now()
   where id = ped;
  insert into public.pedido_eventos (pedido_id, tipo, texto, usuario_id)
  values (ped, 'COMENTARIO', 'Nota fiscal nº ' || numero || ' anexada (R$ ' || coalesce(valor::text, '?') || ').', auth.uid());
  return novo;
end $$;
revoke execute on function public.registrar_nota_pedido(bigint, text, text, text, timestamptz, numeric, text, text, text, text, text) from public, anon;
grant execute on function public.registrar_nota_pedido(bigint, text, text, text, timestamptz, numeric, text, text, text, text, text) to authenticated;

-- Arquivos: bucket privado, XML e PDF até 10 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('notas-pedido', 'notas-pedido', false, 10485760, array['application/xml', 'text/xml', 'application/pdf'])
on conflict (id) do nothing;
drop policy if exists notas_pedido_ver on storage.objects;
create policy notas_pedido_ver on storage.objects for select to authenticated
  using (bucket_id = 'notas-pedido' and public.tem_papel('admin', 'gerente', 'vendas', 'estoque', 'logistica', 'financeiro'));
drop policy if exists notas_pedido_criar on storage.objects;
create policy notas_pedido_criar on storage.objects for insert to authenticated
  with check (bucket_id = 'notas-pedido' and public.tem_papel('admin', 'gerente', 'vendas', 'estoque', 'logistica'));
drop policy if exists notas_pedido_apagar on storage.objects;
create policy notas_pedido_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'notas-pedido' and public.tem_papel('admin', 'gerente', 'logistica'));
