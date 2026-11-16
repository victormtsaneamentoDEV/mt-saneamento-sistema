-- Entrega padrão de 15 dias em todo item novo do orçamento (Victor, 16/11/2026: "coloque entrega padrão para 15 dias
-- para o vendedor poder alterar"). Só preenche quando o item entra sem prazo; cópia de versão mantém o que veio.

create or replace function public.item_padrao_material_toco()
returns trigger
language plpgsql set search_path = public as $$
declare
  d text := upper(coalesce(new.descricao, ''));
  l numeric;
begin
  if coalesce(current_setting('mt.copiando_versao', true), '') = '1' then
    return new;
  end if;
  -- Prazo de entrega padrão do item: 15 dias (o vendedor muda no item).
  if nullif(trim(coalesce(new.entrega, '')), '') is null then
    new.entrega := '15';
  end if;
  if new.material in ('FFD', 'BORRACHA') then
    if d ~ '(^|[^A-Z])(ANEL|ARRUELA|BORRACHA)' then
      new.material := 'BOR';
    elsif d ~ '(^|[^A-Z])PARAFUSO' then
      new.material := 'AÇO';
    end if;
  end if;
  if new.unidade = 'UN' then
    l := public.comprimento_toco_m(new.descricao);
    if l is not null and l > 0 then
      new.unidade := 'M';
      if new.material = 'FFD' then new.material := 'FF'; end if;  -- toco é flangeado
      new.quantidade := round(new.quantidade * l, 3);
      new.custo_com_ipi := round(new.custo_com_ipi / l, 4);
    end if;
  end if;
  return new;
end $$;


-- Orçamento Nº4 (SM7/Tanks BR, ainda rascunho): itens sem prazo passam a 15 dias.
update public.orcamento_itens set entrega = '15' where orcamento_id = 340 and nullif(trim(coalesce(entrega, '')), '') is null;
