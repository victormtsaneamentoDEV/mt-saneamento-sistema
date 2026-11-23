-- Revisão que se resolve sozinha + itens sem valor e sem quantidade fora do estoque (Victor, 23/11/2026: "tira do
-- estoque os que estão nos 48 sem quantidade; deixe só os que já foram corrigidos, tipo o Ultra PEAD 150x180 e o C22 400").
--   * reavaliar_revisao(produto): a revisão diz o que falta ("saldo"/"quantidade" e/ou "valor"); quando o produto já
--     tem movimento (quantidade) e/ou custo (valor), sai da revisão e volta para o estoque. Revisão de DN/descrição não
--     sai sozinha (desmarcar no Ajuste).
--   * Gatilhos depois de lançar movimento ou custo chamam reavaliar_revisao.
--   * buscar_estoque: item em revisão aparece também no filtro SEM_VALOR (Pendências → Sem valor).
create or replace function public.reavaliar_revisao(produto uuid)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  obs text;
  falta_qtd boolean;
  falta_valor boolean;
begin
  select coalesce(p.obs_revisao, '') into obs from public.produtos p where p.id = produto and p.em_revisao;
  if not found then return false; end if;
  falta_qtd := obs ilike '%saldo%' or obs ilike '%quantidade%';
  falta_valor := obs ilike '%valor%';
  if not (falta_qtd or falta_valor) then return false; end if;
  if falta_qtd and not exists (select 1 from public.movimentos m where m.produto_id = produto) then return false; end if;
  if falta_valor and not exists (select 1 from public.custos_vigentes c where c.produto_id = produto) then return false; end if;
  update public.produtos set em_revisao = false, obs_revisao = null where id = produto;
  return true;
end $$;
revoke execute on function public.reavaliar_revisao(uuid) from public, anon, authenticated;

create or replace function public.revisao_depois_de_lancar()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.reavaliar_revisao(new.produto_id);
  return null;
end $$;
drop trigger if exists trg_movimentos_revisao on public.movimentos;
create trigger trg_movimentos_revisao after insert on public.movimentos for each row execute function public.revisao_depois_de_lancar();
drop trigger if exists trg_custos_revisao on public.custos;
create trigger trg_custos_revisao after insert on public.custos for each row execute function public.revisao_depois_de_lancar();

CREATE OR REPLACE FUNCTION public.buscar_estoque(termo text DEFAULT NULL::text, filtro text DEFAULT NULL::text, categoria_filtro integer DEFAULT NULL::integer, marca_filtro integer DEFAULT NULL::integer)
 RETURNS SETOF estoque_valorizado
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  select e.*
  from public.estoque_valorizado e
  join public.produtos p on p.id = e.id
  where p.ativo
    -- Em revisão fica fora do estoque e das buscas; aparece só em Pendências (Em revisão e Sem valor) (Victor, 23/11/2026).
    and (not coalesce(e.em_revisao, false) or filtro in ('REVISAO', 'SEM_VALOR'))
    and (
      coalesce(trim(termo), '') = ''
      or not exists (
        select 1
        from unnest(string_to_array(public.normalizar(trim(termo)), ' ')) as palavra
        where palavra <> ''
          and public.normalizar(
                p.codigo || ' ' || coalesce(p.codigo_sap, '') || ' ' || p.descricao || ' ' ||
                coalesce(e.categoria, '') || ' ' || coalesce(p.medida, '')
              ) not like '%' || palavra || '%'
      )
    )
    and (
      filtro is null
      or (filtro = 'NEGATIVO' and (e.status = 'NEGATIVO' or e.tem_marca_negativa))
      or (filtro in ('ZERADO', 'REPOR', 'OK') and e.status = filtro)
      or (filtro = 'SEM_VALOR' and e.valor_unitario is null)
      or (filtro = 'REVISAO' and e.em_revisao)
    )
    and (categoria_filtro is null or e.categoria_id = categoria_filtro)
    and (marca_filtro is null or exists (
      select 1 from public.movimentos m where m.produto_id = e.id and m.marca_id = marca_filtro
    ))
  -- Ordem alfanumérica pela descrição: DN 50, DN 80, DN 100… (Victor, 16/11/2026).
  -- Chave sem hífens/espaços repetidos e com "C 11" = "C11" (Victor, 19/11/2026: "arrume o estoque por ordem alfanumérica").
  order by public.chave_alfanumerica(e.descricao) collate public.alfanumerica, e.descricao collate public.alfanumerica, e.id
$function$;

notify pgrst, 'reload schema';
