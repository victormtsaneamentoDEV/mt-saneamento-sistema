-- Planilha de controle de estoque do Leandro (13/11/2026).
-- apelidos: como o produto aparece nas planilhas ("ABA::DESCRIÇÃO", normalizado), para a importação casar
-- sem depender do nome exato do cadastro (ex.: "VALVULA EURO -DN 50" existe nas abas EURO 21 e EURO 23).
alter table public.produtos add column apelidos text[] not null default '{}';
create index produtos_apelidos_idx on public.produtos using gin (apelidos);
comment on column public.produtos.apelidos is 'Nomes usados nas planilhas de estoque ("ABA::DESCRIÇÃO", sem acento, maiúsculo).';

-- Marca VOLT (juntas mecânicas da planilha do estoque).
insert into public.marcas (nome, prioridade) values ('VOLT', 40) on conflict (nome) do nothing;
notify pgrst, 'reload schema';
