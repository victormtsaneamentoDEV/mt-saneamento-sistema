-- Victor, 25/11/2026: "na verdade são 12% − 75%" (itens com IPI em MT): 12% com redução de 75% = 3% (era 13%).
update public.configuracoes set valor = valor || '{"icms": 0.12}'::jsonb where chave = 'resultado_liquido';

create or replace function public.icms_venda_item(descricao text, cfg jsonb)
returns numeric language sql stable set search_path to 'public' as $$
  select case
    when public.ipi_venda_item(descricao, cfg) > 0
      then coalesce((cfg ->> 'icms')::numeric, 0.12) * (1 - coalesce((cfg ->> 'reducao_icms')::numeric, 0.75))
    else coalesce((cfg ->> 'icms_sem_ipi')::numeric, 0.17) * (1 - coalesce((cfg ->> 'reducao_icms_sem_ipi')::numeric, 0.83))
  end
$$;
