-- Lucro líquido de 20% em cada orçamento novo (Victor, 09/12/2026: "arruma para igualar e ficar esses 20% de lucro
-- líquido na proposta de cada orçamento"; escolheu "novos, a partir de agora"). O preço volta a sair da conta
-- (custo + impostos + frete + despesas + comissão + DIFAL + lucro), com lucro (meta_lucro) = 20%, em vez da margem fixa
-- por grupo (1,50–1,60). Mudar frete/UF/contribuinte recalcula o preço e mantém os 20%.
-- Liga/desliga: configuracoes.margem_padrao.ativa (false = conta com lucro; true = margem por grupo como em 02/12/2026).
-- Orçamentos já existentes não mudam ("os que estão feitos não mexe").

update public.configuracoes set valor = valor || '{"ativa": false}'::jsonb where chave = 'margem_padrao';
update public.configuracoes set valor = jsonb_set(valor, '{meta_lucro}', '0.2') where chave = 'resultado_liquido';

create or replace function public.criar_orcamento(cliente bigint default null::bigint)
returns bigint language plpgsql set search_path = public as $$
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
                                 multiplicador, cliente_contribuinte, margem_por_grupo)
  values (auth.uid(), public.proximo_numero_proposta(auth.uid()), c.id, c.razao_social, c.documento, c.ie,
          c.endereco, c.cidade, c.uf, c.contato, c.telefone, c.celular, c.email,
          coalesce((select (valor #>> '{}')::numeric from public.configuracoes where chave = 'multiplicador_padrao'), 1.6),
          c.contribuinte_icms,
          coalesce((select (valor ->> 'ativa')::boolean from public.configuracoes where chave = 'margem_padrao'), true))
  returning id into novo;
  update public.orcamentos set raiz_id = novo where id = novo;
  return novo;
end $$;
