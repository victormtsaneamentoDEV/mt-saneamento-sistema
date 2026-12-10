-- Contato tirado do PDF do edital (Victor, 10/12/2026: "conseguimos buscar alguma informação para entrar em contato?").
-- O robô (captacao.py) baixa o edital no PNCP, acha o e-mail/telefone do setor de licitação e o site do órgão
-- (domínio do e-mail). Grava no edital e preenche o comprador na Prospecção (só campo vazio).

alter table public.licitacoes
  add column if not exists contatos_em timestamptz,
  add column if not exists contato_email text,
  add column if not exists contato_telefone text,
  add column if not exists contato_emails text[];

create or replace function public.registrar_contatos_editais(dados jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  update public.licitacoes l
     set contatos_em = now(),
         contato_email = nullif(lower(x->>'email'), ''),
         contato_telefone = nullif(x->>'telefone', ''),
         contato_emails = array(select jsonb_array_elements_text(coalesce(x->'outros_emails', '[]')))
    from jsonb_array_elements(coalesce(dados, '[]')) x
   where l.numero_controle = x->>'numero_controle';

  update public.prospeccao p
     set email = coalesce(nullif(p.email, ''), nullif(lower(x->>'email'), '')),
         -- número antigo da Receita (7 dígitos) dá lugar ao do edital
         telefone = case when p.telefone ilike '%antigo%' then coalesce(nullif(x->>'telefone', ''), p.telefone)
                         else coalesce(nullif(p.telefone, ''), nullif(x->>'telefone', '')) end,
         site = coalesce(nullif(p.site, ''), nullif(x->>'site', ''))
    from jsonb_array_elements(coalesce(dados, '[]')) x
   where p.cnpj = x->>'cnpj' and (x->>'email' is not null or x->>'telefone' is not null);
  get diagnostics n = row_count;
  return jsonb_build_object('editais', jsonb_array_length(coalesce(dados, '[]')), 'compradores', n);
end $$;
revoke execute on function public.registrar_contatos_editais(jsonb) from public, anon, authenticated;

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
                                                    order by prioridade, compras_valor desc limit 200) c), '[]'),
    -- Um edital por órgão (o mais novo) ainda não lido; o mesmo órgão não precisa ser lido de novo.
    'editais', coalesce((select jsonb_agg(jsonb_build_object('numero_controle', numero_controle, 'cnpj', cnpj,
                                 'ano', ano, 'sequencial', sequencial))
                           from (select distinct on (cnpj) * from public.licitacoes l
                                  where contatos_em is null and cnpj is not null
                                    and not exists (select 1 from public.licitacoes o
                                                     where o.cnpj = l.cnpj and o.contato_email is not null)
                                  order by cnpj, publicado_em desc nulls last limit 60) e), '[]'))
$$;
revoke execute on function public.captacao_pendencias() from public, anon, authenticated;
