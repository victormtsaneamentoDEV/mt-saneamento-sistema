-- Tubo/toco: não acrescentar mais "L=…" na descrição (Victor, 07/12/2026: "tire a descrição do L nos tubos, tá
-- repetindo comprimento"). O nome padrão da PAM já traz o comprimento em mm ("TUBO TFL.10 200 5800"); quem digitou
-- "L=" à mão continua com o "L=" dele. Continua: toco/tubo por peça (UN) e material FF.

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
  -- Toco/tubo com medida fica por peça (UN); o comprimento fica como está na descrição (sem "L=" a mais).
  l := public.comprimento_toco_m(new.descricao);
  if l is not null and l > 0 and new.material = 'FFD' then
    new.material := 'FF';  -- toco é flangeado
  end if;
  return new;
end $$;
