-- Contribuinte de ICMS automático pela IE (Victor, 30/11/2026: "na hora de escolher o cliente ver se é contribuinte
-- e colocar automático os impostos"; sem IE = NÃO contribuinte). Com IE (8+ dígitos) = contribuinte; sem IE, IE
-- "ISENTO", CPF sem IE ou órgão público = não contribuinte. O orçamento copia do cadastro (criar_orcamento) e o banco
-- já aplica ICMS pela UF e DIFAL. Preencher a IE depois troca sozinho; escolha manual é respeitada.
-- Testado com rollback (novo sem IE → false; preencheu IE → true; manual → mantido; ISENTO → false; prefeitura → false).
create or replace function public.contribuinte_pela_ie(ie text, documento text, razao text)
returns boolean language sql immutable set search_path = '' as $$
  select case
    when coalesce(razao, '') ~* '(PREFEITURA|MUNICIPIO|MUNICÍPIO|CAMARA MUNICIPAL|SECRETARIA|GOVERNO|ESTADO DE|SAAE|DAE |DAAE|AUTARQUIA|FUNDO MUNICIPAL|CONSORCIO INTERMUNICIPAL|SERVICO AUTONOMO|SERVIÇO AUTÔNOMO|UNIVERSIDADE FEDERAL|INSTITUTO FEDERAL|TRIBUNAL|MINISTERIO|EXERCITO|FUNDACAO MUNICIPAL)' then false
    when length(regexp_replace(coalesce(ie, ''), '[^0-9]', '', 'g')) >= 8 then true
    else false
  end
$$;

create or replace function public.cliente_contribuinte_pela_ie()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.contribuinte_icms is null
     or (tg_op = 'UPDATE' and new.ie is distinct from old.ie and new.contribuinte_icms is not distinct from old.contribuinte_icms) then
    new.contribuinte_icms := public.contribuinte_pela_ie(new.ie, new.documento, new.razao_social);
  end if;
  return new;
end $$;

drop trigger if exists trg_clientes_contribuinte_pela_ie on public.clientes;
create trigger trg_clientes_contribuinte_pela_ie before insert or update on public.clientes
for each row execute function public.cliente_contribuinte_pela_ie();
