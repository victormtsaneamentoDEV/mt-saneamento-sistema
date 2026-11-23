-- Corrigir o saldo de um produto marca a marca (Victor, 23/11/2026: "arrume para o administrador editar os itens do
-- estoque, como nome, quantidade, marca"). Na tela Ajuste: digita o saldo certo de cada marca (ou põe numa marca nova) e
-- o sistema lança a diferença como AJUSTE_ENTRADA / AJUSTE_SAIDA, com o motivo, num grupo só. Estoque continua mudando só
-- por movimento com motivo. Quem lança: Admin, Gerente e Estoque (mesma regra dos ajustes; RLS de movimentos).
create or replace function public.corrigir_saldo(produto uuid, saldos jsonb, motivo text)
returns integer
language plpgsql security invoker set search_path = public as $$
declare
  item jsonb;
  atual numeric;
  novo numeric;
  m smallint;
  n integer := 0;
  g uuid := extensions.gen_random_uuid();
begin
  if not public.tem_papel('admin', 'gerente', 'estoque') then
    raise exception 'Só Admin, Gerente e Estoque corrigem saldo.' using errcode = 'insufficient_privilege';
  end if;
  if coalesce(length(trim(motivo)), 0) < 3 then
    raise exception 'Escreva o motivo da correção.' using errcode = 'invalid_parameter_value';
  end if;
  if not exists (select 1 from public.produtos p where p.id = produto and p.excluido_em is null) then
    raise exception 'Produto não encontrado.' using errcode = 'no_data_found';
  end if;
  for item in select value from jsonb_array_elements(saldos) loop
    m := (item ->> 'marca_id')::smallint;
    novo := (item ->> 'saldo')::numeric;
    if novo is null or novo < 0 then
      raise exception 'Saldo inválido (use 0 ou mais).' using errcode = 'invalid_parameter_value';
    end if;
    if not exists (select 1 from public.marcas where id = m) then
      raise exception 'Marca não encontrada.' using errcode = 'invalid_parameter_value';
    end if;
    select coalesce(sum(public.sinal_movimento(mv.tipo) * mv.quantidade), 0) into atual
      from public.movimentos mv where mv.produto_id = produto and mv.marca_id = m;
    if novo <> atual then
      insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, grupo)
      values (produto, m, case when novo > atual then 'AJUSTE_ENTRADA' else 'AJUSTE_SAIDA' end::public.tipo_movimento,
              abs(novo - atual), 'Correção de saldo: ' || trim(motivo), g);
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;
revoke execute on function public.corrigir_saldo(uuid, jsonb, text) from public, anon;
grant execute on function public.corrigir_saldo(uuid, jsonb, text) to authenticated;

notify pgrst, 'reload schema';
