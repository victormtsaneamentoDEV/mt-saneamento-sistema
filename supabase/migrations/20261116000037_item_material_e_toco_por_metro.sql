-- Itens do orçamento (Victor, 16/11/2026: "arrume uma sigla para borracha, e a sigla M quando for toco e deixe a
-- quantidade certa").
--
-- Antes do cálculo do preço (trg_orcamento_itens_difal), um gatilho acerta, só na inclusão do item:
--   * Material: anel/arruela/borracha → BOR; parafuso → AÇO; toco → FF (quando veio o padrão FFD ou BORRACHA).
--   * Toco (TOCO, TOF… ou tubo flangeado TFL…) lançado em UN: passa para M, com a quantidade em metros
--     (peças × comprimento) e o custo por metro (custo da peça ÷ comprimento). O total do item não muda.
--     Comprimento: "L=500 MM" / "L=3,00 M" na descrição, ou o último número da descrição PAM ("TOF.10 200 500").
-- Cópia de versão (mt.copiando_versao) não mexe em nada.

create or replace function public.comprimento_toco_m(descricao text)
returns numeric
language plpgsql immutable set search_path = public as $$
declare
  d text := upper(coalesce(descricao, ''));
  m text[];
begin
  if d !~ '(^|[^A-Z])(TOCO|TOF|TFL|TUBO-FL)' then
    return null;
  end if;
  m := regexp_match(d, 'L\s*=\s*(\d+(?:[.,]\d+)?)\s*(MM|M)\M');
  if m is not null then
    return case when m[2] = 'MM' then replace(m[1], ',', '.')::numeric / 1000 else replace(m[1], ',', '.')::numeric end;
  end if;
  -- Descrição da tabela PAM: "... TOF.10 200 500" / "... TFLAZ.10 200 3000" (DN e comprimento em mm no fim).
  m := regexp_match(d, '\m(TOF|TFL)[A-Z_]*(?:\.[\d/]+)?\s+\d+\s+(\d{3,5})\s*$');
  if m is not null then
    return m[2]::numeric / 1000;
  end if;
  return null;
end $$;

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

drop trigger if exists trg_orcamento_itens_a_padrao on public.orcamento_itens;
create trigger trg_orcamento_itens_a_padrao before insert on public.orcamento_itens
  for each row execute function public.item_padrao_material_toco();

-- Materiais já gravados como BORRACHA viram a sigla.
update public.orcamento_itens set material = 'BOR' where material = 'BORRACHA';
