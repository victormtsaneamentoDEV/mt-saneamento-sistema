-- Documentos da empresa para licitação + acompanhamento da licitação (Victor, 10/12/2026: "pode fazer os 3").
--  1. documentos_empresa: cada certidão/documento com o PDF (Storage, bucket privado "documentos-empresa"), emissão e
--     validade. Aviso no celular 15 dias antes de vencer e quando vence (1 vez cada; trocar a validade/arquivo zera).
--  2. O pacote de habilitação (zip com os válidos) é montado no app (/api/documentos/pacote).
--  3. licitacoes ganha andamento, lista de conferência (checklist) e anotações, gravados por
--     salvar_acompanhamento_licitacao() (a tabela só tem leitura para o app).
-- Veem/mexem: Admin, Gerente, Vendas e Financeiro (certidões). Apagar documento: Admin, Gerente e Financeiro.

create table if not exists public.documentos_empresa (
  id bigint generated always as identity primary key,
  tipo text not null,                 -- chave do catálogo (lib/documentos.ts): cnd_federal, crf_fgts, atestado…
  nome text not null check (length(trim(nome)) > 1),
  emissao date,
  validade date,                      -- vazio = não vence (contrato social, atestado…)
  arquivo text,                       -- caminho no bucket documentos-empresa
  arquivo_nome text,
  tamanho integer,
  observacoes text,
  aviso_15_em timestamptz,
  aviso_vencido_em timestamptz,
  criado_por uuid references public.perfis (id) default auth.uid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists documentos_empresa_validade on public.documentos_empresa (validade);

alter table public.documentos_empresa enable row level security;
drop policy if exists documentos_empresa_ver on public.documentos_empresa;
create policy documentos_empresa_ver on public.documentos_empresa for select to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas', 'financeiro'));
drop policy if exists documentos_empresa_criar on public.documentos_empresa;
create policy documentos_empresa_criar on public.documentos_empresa for insert to authenticated
  with check (public.tem_papel('admin', 'gerente', 'vendas', 'financeiro'));
drop policy if exists documentos_empresa_alterar on public.documentos_empresa;
create policy documentos_empresa_alterar on public.documentos_empresa for update to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas', 'financeiro')) with check (public.tem_papel('admin', 'gerente', 'vendas', 'financeiro'));
drop policy if exists documentos_empresa_apagar on public.documentos_empresa;
create policy documentos_empresa_apagar on public.documentos_empresa for delete to authenticated
  using (public.tem_papel('admin', 'gerente', 'financeiro'));
revoke all on public.documentos_empresa from anon;
grant select, insert, update, delete on public.documentos_empresa to authenticated;

-- Trocar validade ou arquivo = documento novo: zera os avisos.
create or replace function public.documentos_empresa_atualizado() returns trigger
language plpgsql set search_path = public as $$
begin
  new.atualizado_em := now();
  if new.validade is distinct from old.validade or new.arquivo is distinct from old.arquivo then
    new.aviso_15_em := null;
    new.aviso_vencido_em := null;
  end if;
  return new;
end $$;
drop trigger if exists documentos_empresa_atualizado on public.documentos_empresa;
create trigger documentos_empresa_atualizado before update on public.documentos_empresa
  for each row execute function public.documentos_empresa_atualizado();
revoke execute on function public.documentos_empresa_atualizado() from public, anon, authenticated;

-- Arquivos: bucket privado, só PDF/imagem, até 20 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documentos-empresa', 'documentos-empresa', false, 20971520, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists documentos_empresa_arq_ver on storage.objects;
create policy documentos_empresa_arq_ver on storage.objects for select to authenticated
  using (bucket_id = 'documentos-empresa' and public.tem_papel('admin', 'gerente', 'vendas', 'financeiro'));
drop policy if exists documentos_empresa_arq_criar on storage.objects;
create policy documentos_empresa_arq_criar on storage.objects for insert to authenticated
  with check (bucket_id = 'documentos-empresa' and public.tem_papel('admin', 'gerente', 'vendas', 'financeiro'));
drop policy if exists documentos_empresa_arq_apagar on storage.objects;
create policy documentos_empresa_arq_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'documentos-empresa' and public.tem_papel('admin', 'gerente', 'vendas', 'financeiro'));

-- Avisos de vencimento (chamado 2×/dia junto com a coleta de licitações, dentro de registrar_licitacoes).
create or replace function public.avisar_documentos_vencendo() returns integer
language plpgsql security definer set search_path = public as $$
declare
  hoje date := (now() at time zone 'America/Cuiaba')::date;
  n integer := 0;
  d record;
begin
  for d in
    select id, nome, validade, (validade < hoje) as vencido from public.documentos_empresa
     where validade is not null
       and ((validade < hoje and aviso_vencido_em is null)
         or (validade >= hoje and validade <= hoje + 15 and aviso_15_em is null))
  loop
    insert into public.notificacoes (usuario_id, texto, url)
    select pf.id,
           case when d.vencido then format('Documento VENCIDO para licitação: %s (venceu em %s). Tire a certidão nova e suba no sistema.', d.nome, to_char(d.validade, 'DD/MM/YYYY'))
                else format('Documento para licitação vence em %s dias: %s (%s).', d.validade - hoje, d.nome, to_char(d.validade, 'DD/MM/YYYY')) end,
           '/documentos'
      from public.perfis pf where pf.ativo and pf.papel in ('admin', 'gerente', 'financeiro');
    if d.vencido then
      update public.documentos_empresa set aviso_vencido_em = now(), aviso_15_em = coalesce(aviso_15_em, now()) where id = d.id;
    else
      update public.documentos_empresa set aviso_15_em = now() where id = d.id;
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke execute on function public.avisar_documentos_vencendo() from public, anon, authenticated;

-- Acompanhamento da licitação (aba "Tenho interesse").
alter table public.licitacoes add column if not exists andamento text
  check (andamento in ('ANALISE', 'PREPARANDO', 'ENVIADA', 'DISPUTA', 'GANHOU', 'PERDEU', 'DESISTIU'));
alter table public.licitacoes add column if not exists checklist jsonb not null default '[]'::jsonb;  -- [{texto, feito}]
alter table public.licitacoes add column if not exists anotacoes text;

create or replace function public.salvar_acompanhamento_licitacao(lic bigint, novo_andamento text, nova_checklist jsonb, novas_anotacoes text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.tem_papel('admin', 'gerente', 'vendas') then
    raise exception 'Só Admin, Gerente e Vendas.' using errcode = 'insufficient_privilege';
  end if;
  if novo_andamento is not null and novo_andamento not in ('ANALISE', 'PREPARANDO', 'ENVIADA', 'DISPUTA', 'GANHOU', 'PERDEU', 'DESISTIU') then
    raise exception 'Andamento inválido.' using errcode = 'invalid_parameter_value';
  end if;
  if jsonb_typeof(coalesce(nova_checklist, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(nova_checklist, '[]'::jsonb)) > 60 then
    raise exception 'Lista inválida.' using errcode = 'invalid_parameter_value';
  end if;
  update public.licitacoes
     set andamento = novo_andamento, checklist = coalesce(nova_checklist, '[]'::jsonb), anotacoes = left(novas_anotacoes, 4000),
         status = case when status = 'NOVA' then 'INTERESSE' else status end,
         status_por = auth.uid(), status_em = now(), atualizado_em = now()
   where id = lic;
  if not found then raise exception 'Licitação não encontrada.' using errcode = 'no_data_found'; end if;
end $$;
revoke execute on function public.salvar_acompanhamento_licitacao(bigint, text, jsonb, text) from public, anon;
grant execute on function public.salvar_acompanhamento_licitacao(bigint, text, jsonb, text) to authenticated;

-- Coleta 2×/dia: texto do aviso com o filtro novo (10/12/2026) e, junto, os avisos de documentos.
create or replace function public.registrar_licitacoes(lote jsonb)
 returns integer
 language plpgsql security definer set search_path to 'public'
as $function$
declare
  novas integer;
  exemplo text;
begin
  with dados as (
    select * from jsonb_to_recordset(lote) as x(
      numero_controle text, cnpj text, ano integer, sequencial integer, orgao text, unidade text, municipio text, uf text,
      modalidade text, objeto text, informacao text, valor_estimado numeric, abertura timestamptz, encerramento timestamptz,
      publicado_em timestamptz, link_origem text, srp boolean, motivo text, palavras text[], itens jsonb, total_itens integer)
  ), ins as (
    insert into public.licitacoes (numero_controle, cnpj, ano, sequencial, orgao, unidade, municipio, uf, modalidade, objeto,
                                   informacao, valor_estimado, abertura, encerramento, publicado_em, link_origem, srp, motivo,
                                   palavras, itens, total_itens)
    select numero_controle, cnpj, ano, sequencial, orgao, unidade, municipio, uf, modalidade, objeto, informacao, valor_estimado,
           abertura, encerramento, publicado_em, link_origem, srp, motivo, coalesce(palavras, '{}'), coalesce(itens, '[]'), total_itens
      from dados
    on conflict (numero_controle) do update
      set encerramento = excluded.encerramento, abertura = excluded.abertura, valor_estimado = excluded.valor_estimado,
          itens = excluded.itens, palavras = excluded.palavras, total_itens = excluded.total_itens, motivo = excluded.motivo,
          atualizado_em = now()
    returning (xmax = 0) as nova, objeto, municipio, uf
  )
  select count(*) filter (where nova),
         (select format('%s (%s/%s)', left(objeto, 90), municipio, uf) from ins where nova limit 1)
    into novas, exemplo from ins;

  if novas > 0 then
    insert into public.notificacoes (usuario_id, texto, url)
    select pf.id,
           case when novas = 1 then format('Licitação nova (tubos, conexões ou válvulas de ferro fundido): %s', exemplo)
                else format('%s licitações novas (tubos, conexões ou válvulas de ferro fundido). Ex.: %s', novas, exemplo) end,
           '/licitacoes'
      from public.perfis pf where pf.ativo and pf.papel in ('admin', 'gerente', 'vendas');
  end if;
  perform public.avisar_documentos_vencendo();
  return novas;
end $function$;
revoke execute on function public.registrar_licitacoes(jsonb) from public, anon, authenticated;
