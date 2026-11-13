-- Contribuinte de ICMS no cadastro do cliente (Victor, 13/11/2026). Não sai na proposta.
-- Orçamento novo já nasce com essa informação; não contribuinte fora de MT → DIFAL entra no preço.

alter table public.clientes add column contribuinte_icms boolean;
comment on column public.clientes.contribuinte_icms is 'Contribuinte de ICMS? null = não informado.';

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
                                 multiplicador, cliente_contribuinte)
  values (auth.uid(), public.proximo_numero_proposta(auth.uid()), c.id, c.razao_social, c.documento, c.ie,
          c.endereco, c.cidade, c.uf, c.contato, c.telefone, c.celular, c.email,
          coalesce((select (valor #>> '{}')::numeric from public.configuracoes where chave = 'multiplicador_padrao'), 1.6),
          c.contribuinte_icms)
  returning id into novo;
  update public.orcamentos set raiz_id = novo where id = novo;
  return novo;
end $$;

-- Os 2 orçamentos com CNPJ conhecido nesta data: SM7 (tem IE, atacadista) é contribuinte.
notify pgrst, 'reload schema';
