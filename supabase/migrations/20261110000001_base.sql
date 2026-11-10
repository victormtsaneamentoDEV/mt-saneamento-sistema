-- =============================================================================
-- MT Saneamento — Fase 1: base (usuários e papéis, catálogo, custos, estoque, auditoria)
-- Regras:
--   * Estoque é um RAZÃO: o saldo nunca é digitado, é a soma de `movimentos`.
--   * Movimentos são imutáveis (correção = novo movimento de ajuste com motivo).
--   * Custo fica em `custos` (histórico); papéis Estoque e Logística NÃO leem essa tabela.
--   * Nada é apagado de verdade: `excluido_em` (exclusão lógica) + `auditoria`.
-- =============================================================================

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

-- Texto normalizado para busca: minúsculas e sem acento ("Válvula" = "valvula").
create or replace function public.normalizar(texto text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(texto, '')))
$$;

-- -----------------------------------------------------------------------------
-- Papéis e perfis
-- -----------------------------------------------------------------------------
create type public.papel as enum ('admin', 'gerente', 'vendas', 'estoque', 'financeiro', 'logistica', 'leitura');

create table public.perfis (
  id          uuid primary key references auth.users (id) on delete cascade,
  nome        text not null,
  email       text,
  celular     text,
  papel       public.papel not null default 'leitura',
  -- Cadastro novo entra inativo: o Admin libera e escolhe o papel.
  ativo       boolean not null default false,
  criado_em   timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
comment on table public.perfis is 'Um perfil por usuário do Supabase Auth. Cadastro entra inativo até o Admin liberar.';

-- Papel do usuário logado (null se não logado ou inativo). SECURITY DEFINER evita recursão no RLS.
create or replace function public.papel_atual() returns public.papel
language sql stable security definer set search_path = public as $$
  select papel from public.perfis where id = auth.uid() and ativo
$$;

create or replace function public.tem_papel(variadic papeis public.papel[]) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.papel_atual() = any (papeis), false)
$$;

-- Cria o perfil automaticamente no cadastro (nome e celular vêm do formulário).
create or replace function public.criar_perfil_no_cadastro() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfis (id, nome, email, celular)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nome', ''), split_part(new.email, '@', 1)),
    new.email,
    nullif(new.raw_user_meta_data ->> 'celular', '')
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger trg_criar_perfil after insert on auth.users
  for each row execute function public.criar_perfil_no_cadastro();

-- -----------------------------------------------------------------------------
-- Configurações
-- -----------------------------------------------------------------------------
create table public.configuracoes (
  chave       text primary key,
  valor       jsonb not null,
  descricao   text,
  atualizado_em timestamptz not null default now()
);

insert into public.configuracoes (chave, valor, descricao) values
  ('multiplicador_padrao', '1.6',   'Preço com IPI = ARRED.PARA.CIMA(custo com IPI × multiplicador)'),
  ('ipi_padrao',           '0.0325','IPI padrão de tubos e conexões quando o item não tem alíquota própria'),
  ('estoque_minimo_padrao','5',     'REPOR quando saldo ≤ mínimo'),
  ('validade_proposta_dias','5',    'Validade padrão da proposta'),
  ('fator_fabricacao',     '1.05',  'Acréscimo no custo do tubo fabricado');

-- -----------------------------------------------------------------------------
-- Catálogo
-- -----------------------------------------------------------------------------
create table public.marcas (
  id          smallint generated always as identity primary key,
  nome        text not null unique,
  -- Menor = preferida. PAM = 1 (só vende outra marca se a PAM não tiver).
  prioridade  smallint not null default 100,
  ativa       boolean not null default true,
  criado_em   timestamptz not null default now()
);

insert into public.marcas (nome, prioridade) values
  ('PAM', 1), ('ANGOLINI', 10), ('FANUEL', 20), ('INAPI', 30), ('SEM MARCA', 90);

create table public.categorias (
  id          integer generated always as identity primary key,
  nome        text not null unique,
  criado_em   timestamptz not null default now()
);

create table public.produtos (
  id              uuid primary key default extensions.gen_random_uuid(),
  -- Código interno (no AppSheet: ID_Produto, ex.: JDTA-0001 ou fc5eb8e7). Chave da importação idempotente.
  codigo          text not null unique,
  codigo_original text,
  codigo_sap      text,
  categoria_id    integer references public.categorias (id),
  descricao       text not null,
  unidade         text not null check (unidade in ('UN', 'M', 'MM')),
  tipo            text,
  modelo          text,
  medida          text,
  dn              integer,
  controla_estoque boolean not null default true,
  ativo           boolean not null default true,
  em_revisao      boolean not null default false,
  obs_revisao     text,
  estoque_minimo  numeric(14, 3) not null default 5 check (estoque_minimo >= 0),
  aliquota_ipi    numeric(6, 4) check (aliquota_ipi is null or aliquota_ipi between 0 and 1),
  multiplicador   numeric(6, 4) check (multiplicador is null or multiplicador > 0),
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now(),
  excluido_em     timestamptz
);

create index produtos_categoria_idx on public.produtos (categoria_id);
create index produtos_busca_idx on public.produtos
  using gin (public.normalizar(codigo || ' ' || coalesce(codigo_sap, '') || ' ' || descricao) extensions.gin_trgm_ops);

-- Exceção de multiplicador por marca.
alter table public.marcas add column multiplicador numeric(6, 4) check (multiplicador is null or multiplicador > 0);

-- -----------------------------------------------------------------------------
-- Custos (histórico). Valor unitário de estoque = custo COM IPI.
-- marca_id nulo = custo de referência sem marca definida (veio assim da planilha).
-- -----------------------------------------------------------------------------
create table public.custos (
  id              bigint generated always as identity primary key,
  produto_id      uuid not null references public.produtos (id),
  marca_id        smallint references public.marcas (id),
  custo_com_ipi   numeric(14, 4) not null check (custo_com_ipi >= 0),
  fonte           text not null,
  vigente_desde   timestamptz not null default now(),
  usuario_id      uuid default auth.uid() references auth.users (id),
  origem_id       text unique,
  criado_em       timestamptz not null default now()
);
create index custos_produto_idx on public.custos (produto_id, marca_id, vigente_desde desc);

-- Custo vigente = o mais recente por produto + marca.
create view public.custos_vigentes with (security_invoker = true) as
select distinct on (produto_id, marca_id)
  produto_id, marca_id, custo_com_ipi, fonte, vigente_desde
from public.custos
order by produto_id, marca_id, vigente_desde desc, id desc;

-- -----------------------------------------------------------------------------
-- Movimentos de estoque (razão imutável)
-- -----------------------------------------------------------------------------
create type public.tipo_movimento as enum (
  'INICIAL', 'ENTRADA', 'SAIDA', 'AJUSTE_ENTRADA', 'AJUSTE_SAIDA', 'TRANSF_ENTRADA', 'TRANSF_SAIDA'
);

create table public.movimentos (
  id              uuid primary key default extensions.gen_random_uuid(),
  produto_id      uuid not null references public.produtos (id),
  marca_id        smallint not null references public.marcas (id),
  tipo            public.tipo_movimento not null,
  quantidade      numeric(14, 3) not null check (quantidade > 0),
  motivo          text,
  documento       text,
  observacoes     text,
  ocorrido_em     timestamptz not null default now(),
  usuario_id      uuid default auth.uid() references auth.users (id),
  -- E-mail de quem lançou no sistema antigo (AppSheet).
  responsavel_legado text,
  -- Idempotência da importação (ex.: 'MOV:3800a20b', 'EIM:EIM-0001').
  origem_id       text unique,
  criado_em       timestamptz not null default now(),
  constraint ajuste_exige_motivo check (
    tipo not in ('AJUSTE_ENTRADA', 'AJUSTE_SAIDA') or nullif(trim(motivo), '') is not null
  )
);
create index movimentos_produto_idx on public.movimentos (produto_id, marca_id);
create index movimentos_data_idx on public.movimentos (ocorrido_em desc);

create or replace function public.bloquear_alteracao() returns trigger language plpgsql as $$
begin
  raise exception 'Movimentos de estoque não podem ser alterados nem apagados. Lance um ajuste com motivo.'
    using errcode = 'check_violation';
end $$;

create trigger trg_movimentos_imutaveis before update or delete on public.movimentos
  for each row execute function public.bloquear_alteracao();

create or replace function public.sinal_movimento(t public.tipo_movimento) returns integer
language sql immutable as $$
  select case when t in ('SAIDA', 'AJUSTE_SAIDA', 'TRANSF_SAIDA') then -1 else 1 end
$$;

-- Saldo por produto + marca.
create view public.saldos_marca with (security_invoker = true) as
select m.produto_id, m.marca_id, sum(public.sinal_movimento(m.tipo) * m.quantidade) as saldo
from public.movimentos m
group by m.produto_id, m.marca_id;

-- Visão do estoque por produto (SEM custo — segura para Estoque e Logística).
create view public.estoque_produtos with (security_invoker = true) as
select
  p.id, p.codigo, p.descricao, p.unidade, p.dn, p.medida, p.tipo, p.modelo,
  p.categoria_id, c.nome as categoria,
  p.estoque_minimo, p.ativo, p.em_revisao, p.obs_revisao, p.controla_estoque,
  coalesce(s.saldo, 0) as saldo,
  s.por_marca,
  case
    when coalesce(s.saldo, 0) < 0 then 'NEGATIVO'
    when coalesce(s.saldo, 0) = 0 then 'ZERADO'
    when coalesce(s.saldo, 0) <= p.estoque_minimo then 'REPOR'
    else 'OK'
  end as status,
  coalesce(s.tem_marca_negativa, false) as tem_marca_negativa
from public.produtos p
left join public.categorias c on c.id = p.categoria_id
left join lateral (
  select
    sum(sm.saldo) as saldo,
    jsonb_object_agg(ma.nome, sm.saldo order by ma.prioridade) filter (where sm.saldo <> 0) as por_marca,
    bool_or(sm.saldo < 0) as tem_marca_negativa
  from public.saldos_marca sm
  join public.marcas ma on ma.id = sm.marca_id
  where sm.produto_id = p.id
) s on true
where p.excluido_em is null;

-- Visão com valor (custo com IPI) — só quem pode ver custo consegue ler `custos`.
-- Valor unitário = custo vigente de referência (marca nula) ou, se não houver, o maior custo vigente entre as marcas.
create view public.estoque_valorizado with (security_invoker = true) as
select e.*,
  cv.custo_com_ipi as valor_unitario,
  round(e.saldo * coalesce(cv.custo_com_ipi, 0), 2) as valor_total
from public.estoque_produtos e
left join lateral (
  select v.custo_com_ipi
  from public.custos_vigentes v
  where v.produto_id = e.id
  order by (v.marca_id is null) desc, v.custo_com_ipi desc
  limit 1
) cv on true;

-- -----------------------------------------------------------------------------
-- Auditoria (quem, quando, antes/depois)
-- -----------------------------------------------------------------------------
create table public.auditoria (
  id          bigint generated always as identity primary key,
  tabela      text not null,
  registro_id text not null,
  acao        text not null check (acao in ('INSERT', 'UPDATE', 'DELETE')),
  antes       jsonb,
  depois      jsonb,
  usuario_id  uuid,
  em          timestamptz not null default now()
);
create index auditoria_registro_idx on public.auditoria (tabela, registro_id, em desc);

create or replace function public.auditar() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  reg jsonb := to_jsonb(coalesce(new, old));
begin
  insert into public.auditoria (tabela, registro_id, acao, antes, depois, usuario_id)
  values (
    tg_table_name,
    coalesce(reg ->> 'id', reg ->> 'chave'),
    tg_op,
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end,
    auth.uid()
  );
  return coalesce(new, old);
end $$;

create or replace function public.tocar_atualizado_em() returns trigger language plpgsql as $$
begin new.atualizado_em := now(); return new; end $$;

create trigger trg_produtos_atualizado before update on public.produtos for each row execute function public.tocar_atualizado_em();
create trigger trg_perfis_atualizado before update on public.perfis for each row execute function public.tocar_atualizado_em();
create trigger trg_config_atualizado before update on public.configuracoes for each row execute function public.tocar_atualizado_em();

create trigger trg_audit_produtos after insert or update or delete on public.produtos for each row execute function public.auditar();
create trigger trg_audit_custos after insert or update or delete on public.custos for each row execute function public.auditar();
create trigger trg_audit_movimentos after insert on public.movimentos for each row execute function public.auditar();
create trigger trg_audit_perfis after insert or update or delete on public.perfis for each row execute function public.auditar();
create trigger trg_audit_marcas after insert or update or delete on public.marcas for each row execute function public.auditar();
create trigger trg_audit_categorias after insert or update or delete on public.categorias for each row execute function public.auditar();
create trigger trg_audit_config after insert or update or delete on public.configuracoes for each row execute function public.auditar();

-- Exclusão física proibida no catálogo: usar excluido_em.
create trigger trg_produtos_sem_delete before delete on public.produtos for each row execute function public.bloquear_alteracao();
create trigger trg_custos_sem_alteracao before update or delete on public.custos for each row execute function public.bloquear_alteracao();

-- -----------------------------------------------------------------------------
-- RLS (permissões por papel, no banco)
-- -----------------------------------------------------------------------------
alter table public.perfis        enable row level security;
alter table public.configuracoes enable row level security;
alter table public.marcas        enable row level security;
alter table public.categorias    enable row level security;
alter table public.produtos      enable row level security;
alter table public.custos        enable row level security;
alter table public.movimentos    enable row level security;
alter table public.auditoria     enable row level security;

-- Perfis: cada um vê o seu; Admin e Gerente veem todos; só o Admin altera papel/ativo.
create policy perfis_ler on public.perfis for select to authenticated
  using (id = auth.uid() or public.tem_papel('admin', 'gerente'));
create policy perfis_admin on public.perfis for update to authenticated
  using (public.tem_papel('admin')) with check (public.tem_papel('admin'));

-- Leitura geral para qualquer usuário ativo.
create policy config_ler on public.configuracoes for select to authenticated using (public.papel_atual() is not null);
create policy config_admin on public.configuracoes for all to authenticated
  using (public.tem_papel('admin')) with check (public.tem_papel('admin'));

create policy marcas_ler on public.marcas for select to authenticated using (public.papel_atual() is not null);
create policy marcas_escrever on public.marcas for all to authenticated
  using (public.tem_papel('admin', 'gerente')) with check (public.tem_papel('admin', 'gerente'));

create policy categorias_ler on public.categorias for select to authenticated using (public.papel_atual() is not null);
create policy categorias_escrever on public.categorias for all to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas')) with check (public.tem_papel('admin', 'gerente', 'vendas'));

create policy produtos_ler on public.produtos for select to authenticated using (public.papel_atual() is not null);
create policy produtos_inserir on public.produtos for insert to authenticated
  with check (public.tem_papel('admin', 'gerente', 'vendas'));
create policy produtos_alterar on public.produtos for update to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas')) with check (public.tem_papel('admin', 'gerente', 'vendas'));

-- Custos: só quem pode ver custo/margem.
create policy custos_ler on public.custos for select to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas', 'leitura'));
create policy custos_inserir on public.custos for insert to authenticated
  with check (public.tem_papel('admin', 'gerente', 'vendas'));

-- Movimentos: todos os ativos leem; Estoque, Admin e Gerente lançam.
create policy movimentos_ler on public.movimentos for select to authenticated using (public.papel_atual() is not null);
create policy movimentos_lancar on public.movimentos for insert to authenticated
  with check (public.tem_papel('admin', 'gerente', 'estoque') and usuario_id = auth.uid());

create policy auditoria_ler on public.auditoria for select to authenticated using (public.tem_papel('admin', 'gerente'));

-- Privilégios de tabela (o RLS filtra as linhas).
revoke all on all tables in schema public from anon;
grant select on public.custos_vigentes, public.saldos_marca, public.estoque_produtos, public.estoque_valorizado to authenticated;
