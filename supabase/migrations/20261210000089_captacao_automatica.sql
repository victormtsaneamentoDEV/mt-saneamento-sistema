-- Captação automática de compradores (Victor, 10/12/2026: "esse do sistema estou achando mt ruim, ta mt manual";
-- "pode fazer tudo"). O robô do PNCP (GitHub Actions) passa a alimentar a Prospecção sozinho:
--   * COMPRADOR: órgão/SAAE/companhia que publicou edital com tubo, conexão ou válvula de ferro (DN 80–700);
--   * CONSTRUTORA: empresa que ganhou contrato de obra de rede de água/esgoto/adutora;
--   * concorrentes: quem ganhou cada item dos editais (resultado do PNCP) e por quanto;
--   * telefone/e-mail pelo CNPJ (cadastro público da Receita, via BrasilAPI).
-- Gravação só por registrar_captacao (security definer, chamada pelo psql do robô).

alter table public.prospeccao
  add column if not exists cnpj text,
  add column if not exists origem text not null default 'MANUAL',
  add column if not exists compras_qtd integer not null default 0,
  add column if not exists compras_valor numeric(16,2) not null default 0,
  add column if not exists ultima_compra date,
  add column if not exists enriquecido_em timestamptz,
  add column if not exists token uuid not null default gen_random_uuid(),
  add column if not exists descadastrado_em timestamptz;

alter table public.prospeccao drop constraint if exists prospeccao_origem_check;
alter table public.prospeccao add constraint prospeccao_origem_check check (origem in ('MANUAL', 'PNCP_COMPRADOR', 'PNCP_CONSTRUTORA'));
create unique index if not exists prospeccao_cnpj on public.prospeccao (cnpj) where cnpj is not null;
create unique index if not exists prospeccao_token on public.prospeccao (token);

-- Cada compra (edital) ou obra (contrato) que fez a empresa entrar na carteira.
create table if not exists public.captacao_registros (
  id text primary key,                       -- nº de controle do PNCP
  tipo text not null check (tipo in ('EDITAL', 'OBRA')),
  prospeccao_id bigint references public.prospeccao (id) on delete cascade,
  orgao_cnpj text,
  orgao text,
  uf text,
  municipio text,
  objeto text,
  valor numeric(16,2),
  data date,
  fornecedor_cnpj text,
  fornecedor text,
  itens jsonb not null default '[]',
  criado_em timestamptz not null default now()
);
create index if not exists captacao_registros_prospeccao on public.captacao_registros (prospeccao_id, data desc);

-- Quem ganhou cada item dos editais de ferro fundido (concorrentes e preços).
create table if not exists public.licitacao_resultados (
  id bigserial primary key,
  numero_controle text not null,
  item integer not null,
  descricao text,
  quantidade numeric,
  unidade text,
  valor_unitario numeric(16,2),
  valor_estimado numeric(16,2),
  fornecedor_cnpj text,
  fornecedor text,
  orgao text,
  uf text,
  data date,
  criado_em timestamptz not null default now(),
  unique (numero_controle, item, fornecedor_cnpj)
);
create index if not exists licitacao_resultados_fornecedor on public.licitacao_resultados (fornecedor_cnpj);
alter table public.licitacoes add column if not exists resultados_em timestamptz;

alter table public.captacao_registros enable row level security;
alter table public.licitacao_resultados enable row level security;
drop policy if exists captacao_registros_ver on public.captacao_registros;
create policy captacao_registros_ver on public.captacao_registros for select to authenticated using (public.tem_papel('admin', 'gerente', 'vendas'));
drop policy if exists licitacao_resultados_ver on public.licitacao_resultados;
create policy licitacao_resultados_ver on public.licitacao_resultados for select to authenticated using (public.tem_papel('admin', 'gerente', 'vendas'));

-- Prioridade automática (só de quem o robô trouxe e ainda está "a contatar"): A = compra muito (3+ vezes ou R$ 1 mi+),
-- B = 2 vezes ou R$ 200 mil+, C = resto; perto de MT (MT, MS, GO, RO, TO) sobe um nível.
create or replace function public.prioridade_captacao(qtd integer, valor numeric, uf text)
returns text language sql immutable set search_path = '' as $$
  select case when n >= 3 then 'A' when n = 2 then 'B' else 'C' end
    from (select case when qtd >= 3 or valor >= 1000000 then 3 when qtd >= 2 or valor >= 200000 then 2 else 1 end
                 + case when uf in ('MT', 'MS', 'GO', 'RO', 'TO') then 1 else 0 end as n) x
$$;

-- dados = { registros: [{id, tipo, cnpj, nome, tipo_prospeccao, uf, cidade, orgao_cnpj, orgao, municipio, objeto, valor,
--                         data, fornecedor_cnpj, fornecedor, itens}],
--           resultados: [{numero_controle, item, descricao, quantidade, unidade, valor_unitario, valor_estimado,
--                         fornecedor_cnpj, fornecedor, orgao, uf, data}],
--           verificadas: [numero_controle…], cnpjs: [{cnpj, email, telefone, cidade, uf, fantasia}] }
create or replace function public.registrar_captacao(dados jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $function$
declare
  r jsonb;
  pid bigint;
  novos integer := 0;
  tocados bigint[] := '{}';
  exemplo text;
  n_res integer := 0;
  n_enr integer := 0;
begin
  -- Compradores que já estão na tela de Licitações também entram (edital = compra do órgão).
  dados := jsonb_set(coalesce(dados, '{}'), '{registros}', coalesce(dados->'registros', '[]') || coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', l.numero_controle, 'tipo', 'EDITAL', 'cnpj', l.cnpj,
      'nome', case when l.municipio is null or position(upper(l.municipio) in upper(l.orgao)) > 0 then l.orgao
                   else l.orgao || ' — ' || l.municipio end,
      'tipo_prospeccao', null, 'uf', l.uf, 'cidade', l.municipio, 'orgao_cnpj', l.cnpj, 'orgao', l.orgao,
      'municipio', l.municipio, 'objeto', l.objeto,
      'valor', coalesce(nullif((select sum((i->>'quantidade')::numeric * (i->>'valor')::numeric) from jsonb_array_elements(l.itens) i), 0), l.valor_estimado),
      'data', (l.publicado_em at time zone 'America/Cuiaba')::date, 'itens', l.itens))
      from public.licitacoes l
     where l.cnpj is not null and not exists (select 1 from public.captacao_registros c where c.id = l.numero_controle)), '[]'));

  for r in select * from jsonb_array_elements(dados->'registros') loop
    continue when coalesce(r->>'cnpj', '') !~ '^\d{14}$' or coalesce(r->>'nome', '') = '';
    continue when exists (select 1 from public.captacao_registros c where c.id = r->>'id');
    pid := null;
    select id into pid from public.prospeccao where cnpj = r->>'cnpj';
    if pid is null then
      select id into pid from public.prospeccao
       where cnpj is null and lower(regexp_replace(nome, '\s+', ' ', 'g')) = lower(regexp_replace(r->>'nome', '\s+', ' ', 'g'))
         and coalesce(uf, '') = coalesce(r->>'uf', '');
      if pid is not null then
        update public.prospeccao set cnpj = r->>'cnpj' where id = pid;
      end if;
    end if;
    if pid is null then
      insert into public.prospeccao (nome, tipo, uf, cidade, prioridade, situacao, cnpj, origem, observacoes)
      values (r->>'nome',
              coalesce(r->>'tipo_prospeccao', case when r->>'tipo' = 'OBRA' then 'CONSTRUTORA' else 'MUNICIPAL' end),
              nullif(r->>'uf', ''), nullif(r->>'cidade', ''), 'C', 'A_CONTATAR', r->>'cnpj',
              case when r->>'tipo' = 'OBRA' then 'PNCP_CONSTRUTORA' else 'PNCP_COMPRADOR' end,
              case when r->>'tipo' = 'OBRA' then 'Captada sozinha do PNCP: ganhou obra de rede de água/esgoto (vai comprar material).'
                   else 'Captado sozinho do PNCP: publicou compra de tubo/conexão/válvula de ferro fundido.' end)
      on conflict do nothing
      returning id into pid;
      if pid is null then
        continue;
      end if;
      novos := novos + 1;
      exemplo := coalesce(exemplo, format('%s (%s)', r->>'nome', r->>'uf'));
    end if;
    insert into public.captacao_registros (id, tipo, prospeccao_id, orgao_cnpj, orgao, uf, municipio, objeto, valor, data,
                                           fornecedor_cnpj, fornecedor, itens)
    values (r->>'id', r->>'tipo', pid, r->>'orgao_cnpj', r->>'orgao', r->>'uf', r->>'municipio', left(r->>'objeto', 1000),
            nullif(r->>'valor', '')::numeric, nullif(r->>'data', '')::date, r->>'fornecedor_cnpj', r->>'fornecedor',
            coalesce(r->'itens', '[]'))
    on conflict (id) do nothing;
    tocados := tocados || pid;
  end loop;

  -- Totais e prioridade de quem recebeu compra/obra nova.
  update public.prospeccao p
     set compras_qtd = t.qtd, compras_valor = t.valor, ultima_compra = t.ultima,
         prioridade = case when p.origem <> 'MANUAL' and p.situacao = 'A_CONTATAR'
                           then public.prioridade_captacao(t.qtd, t.valor, p.uf) else p.prioridade end,
         produtos = coalesce(p.produtos, t.objeto)
    from (select prospeccao_id, count(*)::int qtd, coalesce(sum(valor), 0) valor, max(data) ultima,
                 left((array_agg(objeto order by data desc))[1], 300) objeto
            from public.captacao_registros where prospeccao_id = any (tocados) group by 1) t
   where p.id = t.prospeccao_id;

  insert into public.licitacao_resultados (numero_controle, item, descricao, quantidade, unidade, valor_unitario,
                                           valor_estimado, fornecedor_cnpj, fornecedor, orgao, uf, data)
  select x->>'numero_controle', (x->>'item')::int, left(x->>'descricao', 300), nullif(x->>'quantidade', '')::numeric,
         x->>'unidade', nullif(x->>'valor_unitario', '')::numeric, nullif(x->>'valor_estimado', '')::numeric,
         x->>'fornecedor_cnpj', x->>'fornecedor', x->>'orgao', x->>'uf', nullif(x->>'data', '')::date
    from jsonb_array_elements(coalesce(dados->'resultados', '[]')) x
  on conflict do nothing;
  get diagnostics n_res = row_count;

  update public.licitacoes set resultados_em = now()
   where numero_controle in (select jsonb_array_elements_text(coalesce(dados->'verificadas', '[]')));

  -- Contato público do CNPJ: só preenche o que está vazio (o que o vendedor digitou fica).
  update public.prospeccao p
     set email = coalesce(p.email, nullif(lower(x->>'email'), '')),
         telefone = coalesce(p.telefone, nullif(x->>'telefone', '')),
         cidade = coalesce(p.cidade, nullif(x->>'cidade', '')),
         uf = coalesce(p.uf, nullif(x->>'uf', '')),
         enriquecido_em = now()
    from jsonb_array_elements(coalesce(dados->'cnpjs', '[]')) x
   where p.cnpj = x->>'cnpj';
  get diagnostics n_enr = row_count;

  if novos > 0 then
    insert into public.notificacoes (usuario_id, texto, url)
    select pf.id,
           case when novos = 1 then format('Prospecção: 1 comprador novo captado sozinho — %s', exemplo)
                else format('Prospecção: %s compradores/construtoras novos captados sozinhos. Ex.: %s', novos, exemplo) end,
           '/prospeccao?origem=AUTO'
      from public.perfis pf where pf.ativo and pf.papel in ('admin', 'gerente', 'vendas');
  end if;
  return jsonb_build_object('novos', novos, 'resultados', n_res, 'enriquecidos', n_enr);
end $function$;
revoke execute on function public.registrar_captacao(jsonb) from public, anon, authenticated;

-- O que o robô precisa buscar: editais encerrados sem resultado (até 120 dias) e CNPJs sem telefone/e-mail.
create or replace function public.captacao_pendencias()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'licitacoes', coalesce((select jsonb_agg(jsonb_build_object('numero_controle', numero_controle, 'cnpj', cnpj, 'ano', ano,
                                   'sequencial', sequencial, 'orgao', orgao, 'uf', uf, 'itens', itens))
                              from (select * from public.licitacoes
                                     where encerramento < now() - interval '2 days' and encerramento > now() - interval '120 days'
                                       and (resultados_em is null or resultados_em < now() - interval '5 days')
                                       and not exists (select 1 from public.licitacao_resultados r where r.numero_controle = licitacoes.numero_controle)
                                     order by encerramento limit 150) l), '[]'),
    'cnpjs', coalesce((select jsonb_agg(cnpj) from (select cnpj from public.prospeccao
                                                    where cnpj is not null and enriquecido_em is null
                                                    order by prioridade, compras_valor desc limit 200) c), '[]'))
$$;
revoke execute on function public.captacao_pendencias() from public, anon, authenticated;

-- "Sair da lista" do e-mail de apresentação em lote (link público com o token).
create or replace function public.descadastrar_prospeccao(t uuid)
returns text language sql security definer set search_path = '' as $$
  update public.prospeccao set descadastrado_em = coalesce(descadastrado_em, now()), situacao = 'SEM_INTERESSE'
   where token = t returning nome
$$;
revoke execute on function public.descadastrar_prospeccao(uuid) from public;
grant execute on function public.descadastrar_prospeccao(uuid) to anon, authenticated;
