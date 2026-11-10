-- =============================================================================
-- Fase 3 (parte 2): Angolini água/esgoto, clientes, dados do vendedor e orçamentos.
-- =============================================================================

-- 1) Preço de ESGOTO (Angolini tem um preço para água e outro para esgoto).
alter table public.tabelas_preco_itens
  add column preco_sem_ipi_esgoto numeric(14, 4) check (preco_sem_ipi_esgoto is null or preco_sem_ipi_esgoto >= 0),
  add column preco_com_ipi_esgoto numeric(14, 4) check (preco_com_ipi_esgoto is null or preco_com_ipi_esgoto >= 0);

-- As views com "i.*" precisam ser recriadas para enxergar as colunas novas.
drop function if exists public.buscar_precos(text, public.modalidade_preco);
drop view if exists public.precos_vigentes;
create view public.precos_vigentes with (security_invoker = true) as
select i.*, t.marca_id, m.nome as marca, t.modalidade, t.emitida_em
from public.tabelas_vigentes t
join public.tabelas_preco_itens i on i.tabela_id = t.id
join public.marcas m on m.id = t.marca_id;
grant select on public.precos_vigentes to authenticated;

create or replace function public.buscar_precos(termo text, modalidade_filtro public.modalidade_preco default null)
returns setof public.precos_vigentes
language sql stable security invoker set search_path = public as $$
  select p.* from public.precos_vigentes p
  where (modalidade_filtro is null or p.modalidade = modalidade_filtro)
    and not exists (
      select 1 from unnest(string_to_array(public.normalizar(trim(coalesce(termo, ''))), ' ')) palavra
      where palavra <> '' and public.normalizar(p.codigo || ' ' || p.descricao) not like '%' || palavra || '%'
    )
  order by p.marca_id, p.descricao, p.modalidade
$$;
revoke execute on function public.buscar_precos(text, public.modalidade_preco) from public, anon;
grant execute on function public.buscar_precos(text, public.modalidade_preco) to authenticated;

create or replace function public.importar_tabela_preco(meta jsonb, itens jsonb)
returns bigint
language plpgsql security invoker set search_path = public as $$
declare
  marca smallint;
  nova bigint;
  n integer;
begin
  select id into marca from public.marcas where nome = upper(meta ->> 'marca');
  if marca is null then
    raise exception 'Fornecedor/marca desconhecido: %', meta ->> 'marca' using errcode = 'invalid_parameter_value';
  end if;
  if jsonb_typeof(itens) <> 'array' or jsonb_array_length(itens) = 0 then
    raise exception 'A tabela não tem itens.' using errcode = 'invalid_parameter_value';
  end if;
  if exists (select 1 from public.tabelas_preco
             where marca_id = marca and modalidade = (meta ->> 'modalidade')::public.modalidade_preco
               and emitida_em = (meta ->> 'emitida_em')::date and registro = coalesce(meta ->> 'registro', '')) then
    raise exception 'Esta tabela (% % de %, registro %) já foi importada.',
      meta ->> 'marca', meta ->> 'modalidade', to_char((meta ->> 'emitida_em')::date, 'DD/MM/YYYY'), coalesce(nullif(meta ->> 'registro', ''), '-')
      using errcode = 'unique_violation';
  end if;

  insert into public.tabelas_preco (marca_id, modalidade, emitida_em, registro, validade, condicao_pagamento, condicao_entrega, arquivo, itens)
  values (marca, (meta ->> 'modalidade')::public.modalidade_preco, (meta ->> 'emitida_em')::date, coalesce(meta ->> 'registro', ''),
          meta ->> 'validade', meta ->> 'condicao_pagamento', meta ->> 'condicao_entrega', meta ->> 'arquivo', jsonb_array_length(itens))
  returning id into nova;

  insert into public.tabelas_preco_itens
    (tabela_id, codigo, item_tabela, grupo, figura, descricao, usina, aplicacao, ncm, unidade, peso, icms, ipi,
     preco_sem_ipi, preco_com_ipi, preco_sem_ipi_esgoto, preco_com_ipi_esgoto)
  select nova, x.codigo, x.item_tabela, x.grupo, x.figura, x.descricao, x.usina, nullif(x.aplicacao, ''), x.ncm, x.unidade,
         x.peso, x.icms, x.ipi, x.preco_sem_ipi, x.preco_com_ipi, x.preco_sem_ipi_esgoto, x.preco_com_ipi_esgoto
  from jsonb_to_recordset(itens) as x(codigo text, item_tabela integer, grupo text, figura text, descricao text, usina text,
                                       aplicacao text, ncm text, unidade text, peso numeric, icms numeric, ipi numeric,
                                       preco_sem_ipi numeric, preco_com_ipi numeric, preco_sem_ipi_esgoto numeric, preco_com_ipi_esgoto numeric);
  get diagnostics n = row_count;
  if n <> jsonb_array_length(itens) then
    raise exception 'Itens gravados (%) diferente do enviado (%).', n, jsonb_array_length(itens);
  end if;
  return nova;
end $$;

-- 2) Clientes.
create table public.clientes (
  id              bigint generated always as identity primary key,
  codigo_legado   text unique,
  documento       text,               -- CNPJ ou CPF, só dígitos
  razao_social    text not null check (length(trim(razao_social)) > 0),
  fantasia        text,
  ie              text,               -- inscrição estadual ("000000000 - NÃO CONTRIBUINTE" quando for o caso)
  contato         text,
  telefone        text,
  celular         text,
  email           text,
  endereco        text,
  bairro          text,
  cidade          text,
  uf              text check (uf is null or uf ~ '^[A-Z]{2}$'),
  cep             text,
  vendedor_legado text,
  criado_por      uuid default auth.uid() references auth.users (id),
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now(),
  excluido_em     timestamptz
);
create unique index clientes_documento_unico on public.clientes (documento) where documento is not null and excluido_em is null;
create index clientes_busca_idx on public.clientes using gin (public.normalizar(razao_social || ' ' || coalesce(fantasia, '') || ' ' || coalesce(documento, '')) extensions.gin_trgm_ops);

alter table public.clientes enable row level security;
create policy clientes_ler on public.clientes for select to authenticated using (public.papel_atual() is not null);
create policy clientes_inserir on public.clientes for insert to authenticated with check (public.tem_papel('admin', 'gerente', 'vendas'));
create policy clientes_alterar on public.clientes for update to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas')) with check (public.tem_papel('admin', 'gerente', 'vendas'));
create trigger trg_clientes_atualizado before update on public.clientes for each row execute function public.tocar_atualizado_em();
create trigger trg_audit_clientes after insert or update or delete on public.clientes for each row execute function public.auditar();
create trigger trg_clientes_sem_delete before delete on public.clientes for each row execute function public.bloquear_alteracao();

create or replace function public.buscar_clientes(termo text)
returns setof public.clientes
language sql stable security invoker set search_path = public as $$
  -- Cada palavra precisa aparecer no nome/fantasia/cidade ou (se tiver números) no CNPJ/CPF.
  select c.* from public.clientes c
  where c.excluido_em is null
    and not exists (
      select 1 from unnest(string_to_array(public.normalizar(trim(coalesce(termo, ''))), ' ')) palavra
      where palavra <> ''
        and public.normalizar(c.razao_social || ' ' || coalesce(c.fantasia, '') || ' ' || coalesce(c.cidade, '')) not like '%' || palavra || '%'
        and (regexp_replace(palavra, '\D', '', 'g') = '' or coalesce(c.documento, '') not like '%' || regexp_replace(palavra, '\D', '', 'g') || '%')
    )
  order by c.razao_social
$$;

-- 3) Dados de cada vendedor na proposta (o vendedor edita os seus; o Admin edita de todos).
alter table public.perfis
  add column proposta_nome     text,
  add column proposta_celular  text,
  add column proposta_email    text,
  add column proposta_modelo   text not null default 'MT_COMPLETO' check (proposta_modelo in ('MT_COMPLETO', 'MT_SIMPLES')),
  add column proposta_numero_inicial integer not null default 0 check (proposta_numero_inicial >= 0);

create or replace function public.salvar_meus_dados_proposta(nome text, celular text, email text, modelo text)
returns void
language plpgsql security definer set search_path = public as $$
#variable_conflict use_variable
begin
  if not public.tem_papel('admin', 'gerente', 'vendas') then
    raise exception 'Só quem vende tem dados de proposta.' using errcode = 'insufficient_privilege';
  end if;
  update public.perfis
  set proposta_nome = nullif(trim(nome), ''), proposta_celular = nullif(trim(celular), ''),
      proposta_email = nullif(trim(email), ''), proposta_modelo = coalesce(nullif(modelo, ''), proposta_modelo)
  where id = auth.uid();
end $$;

-- Nome de quem vende (para mostrar autor das propostas a todos de vendas).
create or replace function public.vendedores()
returns table (id uuid, nome text)
language sql stable security definer set search_path = public as $$
  select p.id, coalesce(p.proposta_nome, p.nome) from public.perfis p
  where public.papel_atual() is not null and p.papel in ('admin', 'gerente', 'vendas')
  order by 2
$$;

-- 4) Orçamentos.
create type public.status_orcamento as enum ('RASCUNHO', 'ENVIADO', 'APROVADO', 'PERDIDO', 'CANCELADO');

create table public.orcamentos (
  id                 bigint generated always as identity primary key,
  vendedor_id        uuid not null default auth.uid() references auth.users (id),
  numero             integer not null check (numero > 0),
  versao             integer not null default 1 check (versao > 0),
  raiz_id            bigint references public.orcamentos (id),
  atual              boolean not null default true,
  status             public.status_orcamento not null default 'RASCUNHO',
  emitido_em         date not null default public.dia_cuiaba(now()),
  cliente_id         bigint references public.clientes (id),
  -- Cópia dos dados do cliente/entrega como saem na proposta (o cadastro pode mudar depois).
  cliente_nome       text,
  cliente_documento  text,
  cliente_ie         text,
  entrega_local      text,
  entrega_endereco   text,
  entrega_cidade     text,
  entrega_uf         text,
  contato            text,
  telefone           text,
  celular            text,
  email              text,
  finalidade         text not null default 'CONSUMO',
  modalidade_custo   public.modalidade_preco not null default 'CIF',
  multiplicador      numeric(6, 4) not null default 1.6 check (multiplicador > 0),
  prazo_entrega      text not null default 'conforme orçamento',
  condicao_pagamento text not null default 'boleto 30 dias (sujeito a análise de crédito)',
  frete              text not null default 'CIF, posto obra, descarga por conta do cliente',
  impostos           text not null default 'Inclusos (ICMS 12%, PIS 0,65%, COFINS 3,00%, IPI Conexões e Tubos 3,25% - Parafusos 6,5%). ST não incluso',
  validade_dias      integer not null default 5 check (validade_dias > 0),
  observacoes        text,
  criado_em          timestamptz not null default now(),
  atualizado_em      timestamptz not null default now(),
  unique (vendedor_id, numero, versao)
);
create index orcamentos_vendedor_idx on public.orcamentos (vendedor_id, numero desc);
create index orcamentos_cliente_idx on public.orcamentos (cliente_id);

create table public.orcamento_itens (
  id                 bigint generated always as identity primary key,
  orcamento_id       bigint not null references public.orcamentos (id) on delete cascade,
  ordem              integer not null,
  origem             text not null check (origem in ('TABELA', 'ESTOQUE', 'FABRICADO', 'AVULSO')),
  marca              text,
  codigo_fornecedor  text,
  produto_id         uuid references public.produtos (id),
  descricao          text not null check (length(trim(descricao)) > 0),
  material           text not null default 'FFD',
  aplicacao          text not null default 'ÁGUA' check (aplicacao in ('ÁGUA', 'ESGOTO')),
  unidade            text not null check (unidade in ('UN', 'M', 'MM')),
  quantidade         numeric(14, 3) not null check (quantidade > 0),
  custo_com_ipi      numeric(14, 4) not null check (custo_com_ipi >= 0),
  aliquota_ipi       numeric(6, 4) not null check (aliquota_ipi between 0 and 1),
  multiplicador      numeric(6, 4) not null check (multiplicador > 0),
  preco_com_ipi      numeric(14, 2) not null,
  prazo_entrega_dias integer check (prazo_entrega_dias is null or prazo_entrega_dias >= 0),
  constraint un_inteiro check (unidade <> 'UN' or quantidade = trunc(quantidade)),
  -- Regra da MT: preço com IPI = ARRED.PARA.CIMA(custo com IPI × multiplicador), em reais inteiros.
  constraint preco_regra check (preco_com_ipi = ceil(round(custo_com_ipi * multiplicador, 6)))
);
create index orcamento_itens_orcamento_idx on public.orcamento_itens (orcamento_id, ordem);

create trigger trg_orcamentos_atualizado before update on public.orcamentos for each row execute function public.tocar_atualizado_em();
create trigger trg_audit_orcamentos after insert or update or delete on public.orcamentos for each row execute function public.auditar();
create trigger trg_audit_orcamento_itens after insert or update or delete on public.orcamento_itens for each row execute function public.auditar();

-- Só a versão ATUAL e não aprovada/perdida/cancelada pode ser editada (itens também).
create or replace function public.orcamento_editavel(orc bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.orcamentos where id = orc and atual and status in ('RASCUNHO', 'ENVIADO'))
$$;

alter table public.orcamentos enable row level security;
alter table public.orcamento_itens enable row level security;
create policy orcamentos_ler on public.orcamentos for select to authenticated using (public.tem_papel('admin', 'gerente', 'vendas', 'leitura'));
create policy orcamentos_criar on public.orcamentos for insert to authenticated
  with check (public.tem_papel('admin', 'gerente', 'vendas') and vendedor_id = auth.uid());
create policy orcamentos_alterar on public.orcamentos for update to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas')) with check (public.tem_papel('admin', 'gerente', 'vendas'));
create policy orc_itens_ler on public.orcamento_itens for select to authenticated using (public.tem_papel('admin', 'gerente', 'vendas', 'leitura'));
create policy orc_itens_inserir on public.orcamento_itens for insert to authenticated
  with check (public.tem_papel('admin', 'gerente', 'vendas') and public.orcamento_editavel(orcamento_id));
create policy orc_itens_alterar on public.orcamento_itens for update to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas') and public.orcamento_editavel(orcamento_id))
  with check (public.tem_papel('admin', 'gerente', 'vendas') and public.orcamento_editavel(orcamento_id));
create policy orc_itens_apagar on public.orcamento_itens for delete to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas') and public.orcamento_editavel(orcamento_id));

-- Número da próxima proposta do vendedor: maior entre (ponto de partida definido pelo Admin) e (maior número já usado) + 1.
create or replace function public.proximo_numero_proposta(vendedor uuid)
returns integer
language sql stable security definer set search_path = public as $$
  select greatest(
    (select proposta_numero_inicial from public.perfis where id = vendedor),
    coalesce((select max(numero) from public.orcamentos where vendedor_id = vendedor), 0)
  ) + 1
$$;

-- Cria um orçamento novo (com o próximo número do vendedor logado). Trava por vendedor: dois cliques não geram número repetido.
create or replace function public.criar_orcamento(cliente bigint default null)
returns bigint
language plpgsql security invoker set search_path = public as $$
declare
  novo bigint;
  c public.clientes;
begin
  perform pg_advisory_xact_lock(hashtext('orcamento:' || auth.uid()::text));
  if cliente is not null then
    select * into c from public.clientes where id = cliente;
  end if;
  insert into public.orcamentos (vendedor_id, numero, cliente_id, cliente_nome, cliente_documento, cliente_ie,
                                 entrega_endereco, entrega_cidade, entrega_uf, contato, telefone, celular, email,
                                 multiplicador)
  values (auth.uid(), public.proximo_numero_proposta(auth.uid()), c.id, c.razao_social, c.documento, c.ie,
          c.endereco, c.cidade, c.uf, c.contato, c.telefone, c.celular, c.email,
          coalesce((select (valor #>> '{}')::numeric from public.configuracoes where chave = 'multiplicador_padrao'), 1.6))
  returning id into novo;
  update public.orcamentos set raiz_id = novo where id = novo;
  return novo;
end $$;

-- Nova versão (revisão): copia tudo, versão + 1; a anterior fica no histórico (atual = false).
create or replace function public.nova_versao_orcamento(orc bigint)
returns bigint
language plpgsql security invoker set search_path = public as $$
declare
  o public.orcamentos;
  novo bigint;
begin
  select * into o from public.orcamentos where id = orc;
  if not found then raise exception 'Orçamento não encontrado.' using errcode = 'no_data_found'; end if;
  if not o.atual then raise exception 'Só a versão atual pode ser revisada.' using errcode = 'invalid_parameter_value'; end if;
  perform pg_advisory_xact_lock(hashtext('orcamento-versao:' || coalesce(o.raiz_id, o.id)::text));
  update public.orcamentos set atual = false where id = orc;
  insert into public.orcamentos (vendedor_id, numero, versao, raiz_id, atual, status, emitido_em, cliente_id, cliente_nome, cliente_documento,
                                 cliente_ie, entrega_local, entrega_endereco, entrega_cidade, entrega_uf, contato, telefone, celular, email,
                                 finalidade, modalidade_custo, multiplicador, prazo_entrega, condicao_pagamento, frete, impostos,
                                 validade_dias, observacoes)
  select vendedor_id, numero, versao + 1, coalesce(raiz_id, id), true, 'RASCUNHO', public.dia_cuiaba(now()), cliente_id, cliente_nome,
         cliente_documento, cliente_ie, entrega_local, entrega_endereco, entrega_cidade, entrega_uf, contato, telefone, celular, email,
         finalidade, modalidade_custo, multiplicador, prazo_entrega, condicao_pagamento, frete, impostos, validade_dias, observacoes
  from public.orcamentos where id = orc
  returning id into novo;
  insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                      unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, prazo_entrega_dias)
  select novo, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao, unidade, quantidade,
         custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, prazo_entrega_dias
  from public.orcamento_itens where orcamento_id = orc;
  return novo;
end $$;

-- Totais (com IPI) por orçamento.
create view public.orcamentos_resumo with (security_invoker = true) as
select o.*, coalesce(t.total, 0) as total, coalesce(t.itens, 0) as qtd_itens,
       (select coalesce(p.proposta_nome, p.nome) from public.perfis p where p.id = o.vendedor_id) as vendedor_nome_perfil
from public.orcamentos o
left join lateral (
  select sum(round(i.preco_com_ipi * i.quantidade, 2)) as total, count(*) as itens
  from public.orcamento_itens i where i.orcamento_id = o.id
) t on true;

revoke all on public.clientes, public.orcamentos, public.orcamento_itens from anon;
grant select on public.orcamentos_resumo to authenticated;
revoke execute on function public.buscar_clientes(text) from public, anon;
revoke execute on function public.salvar_meus_dados_proposta(text, text, text, text) from public, anon;
revoke execute on function public.vendedores() from public, anon;
revoke execute on function public.orcamento_editavel(bigint) from public, anon;
revoke execute on function public.proximo_numero_proposta(uuid) from public, anon;
revoke execute on function public.criar_orcamento(bigint) from public, anon;
revoke execute on function public.nova_versao_orcamento(bigint) from public, anon;
grant execute on function public.buscar_clientes(text) to authenticated;
grant execute on function public.salvar_meus_dados_proposta(text, text, text, text) to authenticated;
grant execute on function public.vendedores() to authenticated;
grant execute on function public.orcamento_editavel(bigint) to authenticated;
grant execute on function public.proximo_numero_proposta(uuid) to authenticated;
grant execute on function public.criar_orcamento(bigint) to authenticated;
grant execute on function public.nova_versao_orcamento(bigint) to authenticated;
