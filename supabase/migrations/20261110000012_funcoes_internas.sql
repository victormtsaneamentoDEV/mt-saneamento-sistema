-- Funções só internas (usadas por outras funções/gatilhos): não precisam ser chamáveis pela API.
revoke execute on function public.exigir_vendas() from authenticated;
revoke execute on function public.validar_status_orcamento() from authenticated;
