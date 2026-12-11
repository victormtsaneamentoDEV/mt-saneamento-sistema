-- Item sem arredondar (Victor, 11/12/2026: "botão para não arredondar automaticamente na hora de precificar um item").
-- Padrão continua: preço c/ IPI arredondado para cima em reais inteiros. Com orcamento_itens.sem_arredondar = true
-- o preço fica com centavos (arredondado em 2 casas).
alter table public.orcamento_itens add column if not exists sem_arredondar boolean not null default false;

create or replace function public.arredondar_preco(x numeric, exato boolean)
returns numeric language sql immutable set search_path = public as $$
  select case when exato then round(x, 2) else ceil(round(x, 4)) end
$$;

alter table public.orcamento_itens drop constraint preco_regra;
alter table public.orcamento_itens add constraint preco_regra check (preco_com_ipi = public.arredondar_preco(
  custo_com_ipi * multiplicador * (1 - desconto) / (1 - encargos) + coalesce(custo_jti, 0) + coalesce(custo_jte, 0), sem_arredondar));

-- Troca o ceil(round(…, 4)) do gatilho de preço pela função acima (mesmo texto, só o arredondamento muda).
do $$
declare d text;
begin
  d := pg_get_functiondef('public.item_aplicar_difal'::regproc);
  d := replace(d, 'new.preco_com_ipi := ceil(round(', 'new.preco_com_ipi := public.arredondar_preco((');
  d := replace(d, ', 4));', '), new.sem_arredondar);');
  if d like '%ceil(%' then raise exception 'sobrou ceil no gatilho'; end if;
  execute d;

  -- Nova versão do orçamento copia a escolha.
  d := pg_get_functiondef('public.nova_versao_orcamento'::regproc);
  d := replace(d, E'custo_jti, custo_jte)\n', E'custo_jti, custo_jte, sem_arredondar)\n');
  d := replace(d, E'custo_jti, custo_jte\n  from public.orcamento_itens', E'custo_jti, custo_jte, sem_arredondar\n  from public.orcamento_itens');
  if (length(d) - length(replace(d, 'sem_arredondar', ''))) / length('sem_arredondar') <> 2 then
    raise exception 'cópia da versão não ajustada';
  end if;
  execute d;
end $$;

revoke execute on function public.item_aplicar_difal() from public, anon, authenticated;
