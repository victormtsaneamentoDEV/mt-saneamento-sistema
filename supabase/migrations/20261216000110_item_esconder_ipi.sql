-- Esconder o IPI do item na proposta (Victor, 16/12/2026: tubo que, dependendo da quantidade, sai direto da PAM).
-- Só a apresentação muda: o PDF mostra o item sem IPI (valor sem IPI = valor com IPI, IPI 0). Preço e conta não mudam.
alter table public.orcamento_itens add column if not exists esconder_ipi boolean not null default false;

-- Nova versão do orçamento copia a escolha.
do $$
declare d text;
begin
  d := pg_get_functiondef('public.nova_versao_orcamento'::regproc);
  d := replace(d, E'sem_arredondar, preco_fixo)\n', E'sem_arredondar, preco_fixo, esconder_ipi)\n');
  d := replace(d, E'sem_arredondar, preco_fixo\n  from public.orcamento_itens', E'sem_arredondar, preco_fixo, esconder_ipi\n  from public.orcamento_itens');
  if (length(d) - length(replace(d, 'esconder_ipi', ''))) / length('esconder_ipi') <> 2 then
    raise exception 'cópia da versão não ajustada';
  end if;
  execute d;
end $$;
