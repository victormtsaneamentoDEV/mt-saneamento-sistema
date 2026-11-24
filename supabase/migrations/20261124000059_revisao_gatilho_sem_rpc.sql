-- Auditoria de segurança do Supabase (24/11/2026): a função de gatilho revisao_depois_de_lancar (SECURITY DEFINER) estava
-- chamável pela API até sem login (/rest/v1/rpc). Gatilho não precisa de EXECUTE: tira o acesso direto.
revoke execute on function public.revisao_depois_de_lancar() from public, anon, authenticated;
