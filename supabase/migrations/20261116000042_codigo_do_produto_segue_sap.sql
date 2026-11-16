-- Código do produto acompanha o código SAP (Victor, 16/11/2026): ao preencher/mudar o "Código PAM / SAP" de um
-- produto, o código dele passa a ser o SAP — se nenhum outro produto já usa esse código. O código antigo vai para
-- codigo_original (quando vazio) e fica no histórico.

create or replace function public.produto_codigo_segue_sap()
returns trigger
language plpgsql set search_path = public as $$
begin
  new.codigo_sap := nullif(upper(trim(coalesce(new.codigo_sap, ''))), '');
  if new.codigo_sap is not null
     and (tg_op = 'INSERT' or new.codigo_sap is distinct from old.codigo_sap)
     and new.codigo is distinct from new.codigo_sap
     and not exists (select 1 from public.produtos o where o.codigo = new.codigo_sap and o.id <> new.id) then
    new.codigo_original := coalesce(new.codigo_original, new.codigo);
    new.codigo := new.codigo_sap;
  end if;
  return new;
end $$;

drop trigger if exists trg_produtos_codigo_sap on public.produtos;
create trigger trg_produtos_codigo_sap before insert or update of codigo_sap on public.produtos
  for each row execute function public.produto_codigo_segue_sap();
