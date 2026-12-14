-- Orçamento feito fora do sistema (Victor, 14/12/2026: "arrastar um pdf ou um excel de um orçamento feito fora do sistema
-- para colocar ele exatamente igual no sistema"). Os itens entram com o PREÇO do documento (preco_fixo), sem a conta
-- custo × multiplicador; o custo pode ficar em branco e ser informado depois (só muda o lucro). Limpar o preco_fixo
-- volta o item à conta do sistema.
alter table public.orcamentos add column if not exists importado_de text;
alter table public.orcamento_itens add column if not exists preco_fixo numeric(14,2);

alter table public.orcamento_itens drop constraint preco_regra;
alter table public.orcamento_itens add constraint preco_regra check (
  (preco_fixo is not null and preco_com_ipi = preco_fixo)
  or preco_com_ipi = public.arredondar_preco(
    custo_com_ipi * multiplicador * (1 - desconto) / (1 - encargos) + coalesce(custo_jti, 0) + coalesce(custo_jte, 0), sem_arredondar));

do $$
declare d text; n int;
begin
  -- Gatilho de preço: com preco_fixo, o preço é o do documento (os encargos seguem calculados, para o quadro de lucro).
  d := pg_get_functiondef('public.item_aplicar_difal'::regproc);
  n := (length(d) - length(replace(d, 'return new;', ''))) / length('return new;');
  if n <> 2 then raise exception 'gatilho mudou (% return)', n; end if;
  d := replace(d, 'return new;', 'if new.preco_fixo is not null then new.preco_com_ipi := new.preco_fixo; end if;
  return new;');
  execute d;

  -- Nova versão copia o preço fixo.
  d := pg_get_functiondef('public.nova_versao_orcamento'::regproc);
  d := replace(d, E'custo_jti, custo_jte, sem_arredondar)\n', E'custo_jti, custo_jte, sem_arredondar, preco_fixo)\n');
  d := replace(d, E'custo_jti, custo_jte, sem_arredondar\n  from public.orcamento_itens', E'custo_jti, custo_jte, sem_arredondar, preco_fixo\n  from public.orcamento_itens');
  if (length(d) - length(replace(d, 'preco_fixo', ''))) / length('preco_fixo') <> 2 then
    raise exception 'cópia da versão não ajustada';
  end if;
  execute d;
end $$;

revoke execute on function public.item_aplicar_difal() from public, anon, authenticated;
