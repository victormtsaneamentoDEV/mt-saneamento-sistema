-- Fornecedores (Victor, 11/12/2026: "quero deixar uma aba ali em cima no sistema de fornecedores e colocar o contato e os
-- materiais ou itens que eles trabalham"). Cadastro simples: contato, telefones, e-mail, site, cidade/UF, o que vendem
-- (materiais/itens) e marcas. CNPJ e nome nunca duplicam.
create table public.fornecedores (
  id bigint generated always as identity primary key,
  nome text not null,
  documento text,
  contato text,
  telefone text,
  celular text,
  email text,
  site text,
  cidade text,
  uf text,
  materiais text,
  marcas text,
  condicoes text,
  observacoes text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  excluido_em timestamptz
);
create unique index fornecedores_documento_unico on public.fornecedores (documento) where documento is not null and excluido_em is null;
create unique index fornecedores_nome_unico on public.fornecedores (upper(nome)) where excluido_em is null;
alter table public.fornecedores enable row level security;
create policy fornecedores_ver on public.fornecedores for select to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas', 'estoque', 'financeiro', 'leitura'));
create policy fornecedores_criar on public.fornecedores for insert to authenticated
  with check (public.tem_papel('admin', 'gerente', 'vendas', 'estoque'));
create policy fornecedores_alterar on public.fornecedores for update to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas', 'estoque')) with check (public.tem_papel('admin', 'gerente', 'vendas', 'estoque'));
grant select, insert, update on public.fornecedores to authenticated;
