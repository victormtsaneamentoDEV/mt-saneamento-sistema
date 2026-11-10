-- Ajustes apontados pelo verificador de segurança do Supabase.

-- 1) search_path fixo nas funções.
alter function public.bloquear_alteracao() set search_path = '';
alter function public.sinal_movimento(public.tipo_movimento) set search_path = '';
alter function public.tocar_atualizado_em() set search_path = '';

-- 2) Funções de gatilho não devem ser chamáveis pela API (gatilhos continuam funcionando).
revoke execute on function public.auditar() from public, anon, authenticated;
revoke execute on function public.criar_perfil_no_cadastro() from public, anon, authenticated;
revoke execute on function public.bloquear_alteracao() from public, anon, authenticated;
revoke execute on function public.tocar_atualizado_em() from public, anon, authenticated;

-- 3) Funções de papel: só usuário logado (as políticas de RLS precisam delas). Visitante não.
revoke execute on function public.papel_atual() from public, anon;
revoke execute on function public.tem_papel(public.papel[]) from public, anon;
grant execute on function public.papel_atual() to authenticated;
grant execute on function public.tem_papel(public.papel[]) to authenticated;
