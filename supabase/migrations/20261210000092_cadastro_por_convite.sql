-- Cadastro só por convite (Victor, 10/12/2026: "fechar o cadastro aberto").
-- O Admin coloca o e-mail em Mais → Usuários → Convidar; só esse e-mail consegue criar conta.
-- A trava é no banco (antes de gravar em auth.users), então vale até para quem chamar a API direto.

create table public.convites (
  email      text primary key check (email = lower(btrim(email)) and email like '%@%'),
  criado_por uuid references auth.users(id) on delete set null default auth.uid(),
  criado_em  timestamptz not null default now(),
  usado_em   timestamptz
);
alter table public.convites enable row level security;
create policy convites_admin on public.convites for all to authenticated
  using (public.tem_papel('admin'))
  with check (public.tem_papel('admin'));
grant select, insert, delete on public.convites to authenticated;

create or replace function public.exigir_convite() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.convites set usado_em = now()
   where email = lower(btrim(new.email)) and usado_em is null;
  if not found then
    raise exception 'CADASTRO_SO_POR_CONVITE' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function public.exigir_convite() from public, anon, authenticated;

create trigger trg_exigir_convite before insert on auth.users
  for each row execute function public.exigir_convite();
