-- Captação automática: tipo do comprador pelo nome (o banco cria os compradores da tela de Licitações sem tipo e
-- ficavam todos "Serviço municipal"). Mesma regra do scripts/licitacoes/captacao.py (tipo_comprador); o vendedor
-- corrige na ficha se precisar.
create or replace function public.tipo_comprador(nome text)
returns text language sql immutable set search_path = '' as $$
  select case
    when n ~ '\m(aguas de|aegea|iguas?a|brk)\M|concession|ambiental s\.?a|saneamento s\.?a' then 'CONCESSIONARIA'
    when n ~ '\m(companhia|sabesp|sanepar|copasa|embasa|compesa|casan|corsan|cagece|caesb|saneago|sanesul|caern|cagepa|casal|deso|caema|cosanpa|caer|caesa|caerd|cesan|cedae|agespisa)\M' then 'COMPANHIA'
    when n ~ 'autonomo|\m(saae|samae|dmae|dae)\M|departamento (municipal )?de agua|municipio|prefeitura|superintendencia de agua|superint|agua e esgoto|autarquia' then 'MUNICIPAL'
    else 'OUTRO' end
  from (select lower(translate(coalesce(nome, ''), 'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç', 'AAAAEEIOOOUCaaaaeeiooouc')) as n) x
$$;

create or replace function public.prospeccao_tipo_captado()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.origem = 'PNCP_COMPRADOR' and new.tipo = 'MUNICIPAL' then
    new.tipo := public.tipo_comprador(new.nome);
  end if;
  return new;
end $$;
revoke execute on function public.prospeccao_tipo_captado() from public, anon, authenticated;
drop trigger if exists prospeccao_tipo_captado on public.prospeccao;
create trigger prospeccao_tipo_captado before insert on public.prospeccao
  for each row execute function public.prospeccao_tipo_captado();
