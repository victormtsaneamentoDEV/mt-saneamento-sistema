-- DIFAL no orçamento e base do "Resultado líquido" (Marco e Victor, 13/11/2026).
--
-- Cliente NÃO contribuinte de ICMS, mercadoria indo para fora de MT: a MT paga o DIFAL
-- (alíquota interna do estado de destino − alíquota interestadual de MT, 12%) e repassa no preço,
-- "por dentro": preço = custo × multiplicador × (1 − desconto) ÷ (1 − DIFAL).
-- Contribuinte (ou venda dentro de MT, ou não informado): DIFAL 0 — quem paga é o cliente.

alter table public.orcamentos add column cliente_contribuinte boolean;
comment on column public.orcamentos.cliente_contribuinte is
  'Cliente é contribuinte de ICMS? false = não contribuinte (a MT embute o DIFAL nos preços); null = não informado.';

alter table public.orcamento_itens add column difal numeric(6, 4) not null default 0
  check (difal >= 0 and difal < 0.5);
comment on column public.orcamento_itens.difal is 'DIFAL embutido no preço (fração), copiado do orçamento.';

alter table public.orcamento_itens drop constraint preco_regra;
alter table public.orcamento_itens
  add constraint preco_regra check (
    preco_com_ipi = ceil(round(custo_com_ipi * multiplicador * (1 - desconto) / (1 - difal), 4))
  );

-- Percentuais do resultado líquido e ICMS interno por estado (editáveis em Mais → Impostos e custos).
insert into public.configuracoes (chave, valor, descricao) values
  ('resultado_liquido', jsonb_build_object(
     'pis', 0.0065, 'cofins', 0.03, 'icms', 0.12, 'reducao_icms', 0.75,
     'ipi', 0.0325, 'ipi_parafuso', 0.065,
     'sem_ipi', jsonb_build_array('VALVULA', 'VÁLVULA', 'REGISTRO', 'TAMPA', 'TAMPÃO', 'TAMPAO', 'ANEL', 'ARRUELA', 'GALVANIZ'),
     'frete_cif', 0.10, 'despesas', 0.10, 'meta_lucro', 0.10, 'icms_interestadual', 0.12),
   'Percentuais do resultado líquido do orçamento (fração da nota de venda)'),
  ('icms_interno_uf', jsonb_build_object(
     'AC', 0.19, 'AL', 0.205, 'AM', 0.20, 'AP', 0.18, 'BA', 0.205, 'CE', 0.20, 'DF', 0.20, 'ES', 0.17, 'GO', 0.19,
     'MA', 0.23, 'MG', 0.18, 'MS', 0.17, 'MT', 0.17, 'PA', 0.19, 'PB', 0.20, 'PE', 0.205, 'PI', 0.225, 'PR', 0.195,
     'RJ', 0.22, 'RN', 0.20, 'RO', 0.195, 'RR', 0.20, 'RS', 0.17, 'SC', 0.17, 'SE', 0.20, 'SP', 0.18, 'TO', 0.20),
   'Alíquota interna (modal) de ICMS por estado, para o DIFAL — conferir com a contabilidade')
on conflict (chave) do nothing;

-- DIFAL (fração) de um orçamento.
create or replace function public.difal_orcamento(contribuinte boolean, uf text)
returns numeric
language sql stable security definer set search_path = public as $$
  select case
    when contribuinte is distinct from false or uf is null or upper(uf) = 'MT' then 0
    else greatest(0, round(
      coalesce((select (valor ->> upper(uf))::numeric from public.configuracoes where chave = 'icms_interno_uf'), 0)
      - coalesce((select (valor ->> 'icms_interestadual')::numeric from public.configuracoes where chave = 'resultado_liquido'), 0.12)
    , 4))
  end
$$;
revoke execute on function public.difal_orcamento(boolean, text) from public, anon;
grant execute on function public.difal_orcamento(boolean, text) to authenticated;

-- Item: pega o DIFAL do orçamento e recalcula o preço (o banco é quem manda no preço).
create or replace function public.item_aplicar_difal() returns trigger
language plpgsql security definer set search_path = public as $$
declare d numeric;
begin
  select public.difal_orcamento(o.cliente_contribuinte, o.entrega_uf) into d from public.orcamentos o where o.id = new.orcamento_id;
  new.difal := coalesce(d, 0);
  new.preco_com_ipi := ceil(round(new.custo_com_ipi * new.multiplicador * (1 - new.desconto) / (1 - new.difal), 4));
  return new;
end $$;
revoke execute on function public.item_aplicar_difal() from public, anon, authenticated;
create trigger trg_orcamento_itens_difal before insert or update on public.orcamento_itens
  for each row execute function public.item_aplicar_difal();

-- Orçamento: mudou contribuinte ou UF → reaplica nos itens (o gatilho acima recalcula cada preço).
create or replace function public.orcamento_reaplicar_difal() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if public.difal_orcamento(new.cliente_contribuinte, new.entrega_uf)
     is distinct from public.difal_orcamento(old.cliente_contribuinte, old.entrega_uf) then
    update public.orcamento_itens set difal = 0 where orcamento_id = new.id;  -- valor real vem do gatilho do item
  end if;
  return null;
end $$;
revoke execute on function public.orcamento_reaplicar_difal() from public, anon, authenticated;
create trigger trg_orcamentos_difal after update of cliente_contribuinte, entrega_uf on public.orcamentos
  for each row execute function public.orcamento_reaplicar_difal();

notify pgrst, 'reload schema';
