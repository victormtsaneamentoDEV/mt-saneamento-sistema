-- DIFAL com fundo de pobreza por estado (Victor, 10/12/2026, pela tabela de alíquotas interestaduais: "todos serão −12;
-- em alguns estados tem o fundo de pobreza, aí será +2"): DIFAL = ICMS interno do destino − 12% + fundo de pobreza do
-- destino (configuracoes.fcp_uf, fração por UF; estado fora da lista = 0). Continua só para cliente não contribuinte com
-- entrega fora de MT. ICMS interno de cada estado = diagonal da tabela (configuracoes.icms_interno_uf).
insert into public.configuracoes (chave, valor, descricao)
values ('fcp_uf', '{}'::jsonb, 'Fundo de pobreza (FCP) somado ao DIFAL por estado de destino (fração, ex.: 0.02)')
on conflict (chave) do nothing;

update public.configuracoes set valor = jsonb_build_object(
  'AC', 0.19, 'AL', 0.19, 'AM', 0.20, 'AP', 0.18, 'BA', 0.205, 'CE', 0.20, 'DF', 0.20, 'ES', 0.17, 'GO', 0.19,
  'MA', 0.22, 'MG', 0.18, 'MS', 0.17, 'MT', 0.17, 'PA', 0.19, 'PB', 0.20, 'PE', 0.205, 'PI', 0.225, 'PR', 0.195,
  'RJ', 0.20, 'RN', 0.18, 'RO', 0.195, 'RR', 0.20, 'RS', 0.17, 'SC', 0.17, 'SE', 0.19, 'SP', 0.18, 'TO', 0.20),
  descricao = 'ICMS interno de cada estado (tabela de alíquotas, diagonal); DIFAL = estado − 12% + fundo de pobreza (fcp_uf)'
 where chave = 'icms_interno_uf';

create or replace function public.difal_orcamento(contribuinte boolean, uf text)
returns numeric
language sql stable security definer set search_path = public as $$
  select case
    when contribuinte is distinct from false or uf is null or upper(uf) = 'MT' then 0
    else greatest(0, round(
      coalesce((select (valor ->> upper(uf))::numeric from public.configuracoes where chave = 'icms_interno_uf'), 0)
      - coalesce((select (valor ->> 'icms_interestadual')::numeric from public.configuracoes where chave = 'resultado_liquido'), 0.12)
      + coalesce((select (valor ->> upper(uf))::numeric from public.configuracoes where chave = 'fcp_uf'), 0)
    , 4))
  end
$$;
revoke execute on function public.difal_orcamento(boolean, text) from public, anon;
grant execute on function public.difal_orcamento(boolean, text) to authenticated;
