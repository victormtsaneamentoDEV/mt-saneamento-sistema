-- Prospecção só com EMPRESAS PRIVADAS (Victor, 11/12/2026: "tira os órgãos públicos e municipais, aqueles que a gente
-- só venderia sob licitação"). Órgão público (SAAE, prefeitura, companhia estadual, outros órgãos dos editais) fica só
-- na tela de Licitações; o robô segue mandando os compradores, mas só entra concessionária privada.
-- E o WhatsApp da empresa ("listar as que têm WhatsApp para um agente oferecer o catálogo"): 1º celular do telefone
-- (número antigo de 8 dígitos começando com 6–9 ganha o 9 na frente), só dígitos com 55.
create or replace function public.prospeccao_tipo_captado()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.origem = 'PNCP_COMPRADOR' and new.tipo = 'MUNICIPAL' then
    new.tipo := public.tipo_comprador(new.nome);
  end if;
  if new.tipo in ('MUNICIPAL', 'COMPANHIA') or (new.tipo = 'OUTRO' and new.origem = 'PNCP_COMPRADOR') then
    return null;  -- órgão público: não entra na carteira
  end if;
  return new;
end $$;
revoke execute on function public.prospeccao_tipo_captado() from public, anon, authenticated;

delete from public.prospeccao where tipo in ('MUNICIPAL', 'COMPANHIA') or (tipo = 'OUTRO' and origem = 'PNCP_COMPRADOR');
alter table public.prospeccao drop constraint if exists prospeccao_tipo_check;
update public.prospeccao set tipo = 'OUTRO' where tipo not in ('CONCESSIONARIA', 'CONSTRUTORA', 'OUTRO');
alter table public.prospeccao add constraint prospeccao_tipo_check check (tipo in ('CONCESSIONARIA', 'CONSTRUTORA', 'OUTRO'));
alter table public.prospeccao alter column tipo set default 'OUTRO';

create or replace function public.whatsapp_do_telefone(tel text)
returns text language sql immutable set search_path = '' as $$
  select '55' || case when length(m[2]) = 5 then m[1] || m[2] || m[3] else m[1] || '9' || m[2] || m[3] end
    from regexp_matches(coalesce(tel, ''), '\(?(\d{2})\)?\s*(9\d{4}|[6-9]\d{3})-?\s?(\d{4})\M', 'g') as m
   limit 1
$$;
alter table public.prospeccao add column if not exists whatsapp text generated always as (public.whatsapp_do_telefone(telefone)) stored;
