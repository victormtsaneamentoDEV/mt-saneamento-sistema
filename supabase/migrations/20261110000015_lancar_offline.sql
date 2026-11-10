-- Fase 6: lançamentos feitos SEM INTERNET (fila no aparelho) chegam aqui quando a conexão volta.
-- Idempotente: a mesma chave (gerada no aparelho) nunca lança duas vezes, mesmo se o envio for repetido.
-- A data/hora é a de quando foi lançado no aparelho (limitada aos últimos 7 dias e nunca no futuro).
create or replace function public.lancar_offline(
  chave uuid,
  itens jsonb,
  tipo public.tipo_movimento,
  motivo text default null,
  documento text default null,
  ocorrido_em timestamptz default null
) returns setof uuid
language plpgsql security invoker set search_path = public as $$
#variable_conflict use_variable
declare
  item jsonb;
  novo uuid;
  n integer := 0;
  quando timestamptz := least(now(), greatest(coalesce(ocorrido_em, now()), now() - interval '7 days'));
  lote uuid := case when jsonb_array_length(itens) > 1 then extensions.gen_random_uuid() end;
begin
  if tipo not in ('ENTRADA', 'SAIDA') then
    raise exception 'Sem internet só dá para lançar entrada ou saída.' using errcode = 'invalid_parameter_value';
  end if;
  if jsonb_typeof(itens) <> 'array' or jsonb_array_length(itens) = 0 then
    raise exception 'Nenhum item para lançar.' using errcode = 'invalid_parameter_value';
  end if;
  -- Já recebido antes? Devolve o que foi lançado e não lança de novo.
  if exists (select 1 from public.movimentos where origem_id = format('offline:%s:0', chave)) then
    return query select id from public.movimentos where origem_id like format('offline:%s:%%', chave) order by origem_id;
    return;
  end if;
  begin
    for item in select value from jsonb_array_elements(itens) loop
      insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, documento, grupo, ocorrido_em, origem_id, observacoes)
      values ((item ->> 'produto_id')::uuid, (item ->> 'marca_id')::smallint, tipo, (item ->> 'quantidade')::numeric,
              coalesce(nullif(trim(item ->> 'motivo'), ''), nullif(trim(motivo), '')), nullif(trim(documento), ''),
              lote, quando, format('offline:%s:%s', chave, n), 'Lançado sem internet')
      returning id into novo;
      n := n + 1;
      return next novo;
    end loop;
  exception when unique_violation then
    -- Dois envios ao mesmo tempo: o outro já gravou.
    return query select id from public.movimentos where origem_id like format('offline:%s:%%', chave) order by origem_id;
  end;
end $$;
revoke execute on function public.lancar_offline(uuid, jsonb, public.tipo_movimento, text, text, timestamptz) from public, anon;
grant execute on function public.lancar_offline(uuid, jsonb, public.tipo_movimento, text, text, timestamptz) to authenticated;
