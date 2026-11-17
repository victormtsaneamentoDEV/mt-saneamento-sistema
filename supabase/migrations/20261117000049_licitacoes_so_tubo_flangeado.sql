-- Aviso das licitações fala de tubo/toco flangeado de ferro fundido (Victor, 17/11/2026: "buscar apenas por
-- tubos/tocos flangeados de ferro fundido"). Só muda o texto do aviso de registrar_licitacoes.
create or replace function public.registrar_licitacoes(lote jsonb)
returns integer
language plpgsql security definer set search_path = public as $$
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
           case when novas = 1 then format('Licitação nova com tubo/toco flangeado de ferro fundido: %s', exemplo)
                else format('%s licitações novas com tubo/toco flangeado de ferro fundido. Ex.: %s', novas, exemplo) end,
           '/licitacoes'
      from public.perfis pf where pf.ativo and pf.papel in ('admin', 'gerente', 'vendas');
  end if;
  return novas;
end $$;
revoke execute on function public.registrar_licitacoes(jsonb) from public, anon, authenticated;
