-- Segurança (Victor, 10/12/2026: "ve se está tudo seguro… vamos travar ele mais").
-- Quem não está logado (papel anon, a chave pública do site) não precisa de nada no banco além do "sair da lista" do
-- e-mail. As regras de acesso (RLS) já bloqueavam tudo; aqui tiramos também as permissões em si (segunda tranca), e o
-- que for criado daqui para frente já nasce sem permissão para anon.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke execute on all functions in schema public from anon, public;
grant execute on function public.descadastrar_campanha(uuid) to anon;
grant execute on function public.descadastrar_prospeccao(uuid) to anon;

alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from anon, public;
