-- Tubo/toco com medida por QUANTIDADE (UN), não por metro (Victor, 16/11/2026: "deixa por quantidade os tubos medidos,
-- tipo 1 UN, e na descrição do item mostra do jeito que tá no pedido, tipo L= o tamanho que mandaram").
-- Desfaz a conversão para M da migração 37: o item fica em peças e a descrição ganha "L=3,00 M" quando não tiver "L=".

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
  -- Toco/tubo com medida fica por peça (UN), com o comprimento na descrição como no pedido: "L=3,00 M".
  l := public.comprimento_toco_m(new.descricao);
  if l is not null and l > 0 then
    if new.material = 'FFD' then new.material := 'FF'; end if;  -- toco é flangeado
    if d !~ 'L\s*=' then
      new.descricao := new.descricao || ' L=' || replace(to_char(l, 'FM990.00'), '.', ',') || ' M';
    end if;
  end if;
  return new;
end $$;



-- Orçamento Nº4 (SM7/Tanks BR): os dois tocos voltam a 1 peça, com a descrição do pedido do cliente.
update public.orcamento_itens
   set unidade = 'UN', quantidade = 1, custo_com_ipi = round(custo_com_ipi * public.comprimento_toco_m(descricao), 4),
       descricao = case when descricao like 'TUBO-FL TFLAZ%' then 'TOCO FD FLANGES PN10 DN 200MM X L=3,00'
                        else 'TOCO FD FLANGES PN10 DN 200MM X L=0,50' end
 where orcamento_id = 340 and unidade = 'M' and public.comprimento_toco_m(descricao) is not null;
