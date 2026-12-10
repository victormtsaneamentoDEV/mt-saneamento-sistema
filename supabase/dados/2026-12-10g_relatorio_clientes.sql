-- JÁ APLICADO em 10/12/2026 (Victor mandou o RELATORIO_CLIENTES_MT.pdf do sistema antigo, 598 clientes).
-- Cadastro já batia: só 3 telefones vazios preenchidos (C01240, C01048, C00928) e 5 clientes novos (C01336–C01341).
-- E-mails/telefones/IE já existentes não foram trocados (relatório corta e-mails longos).

insert into clientes (codigo_legado, documento, razao_social, fantasia, ie, telefone, email, endereco, bairro, cidade, uf, cep) values
('C01336','16176067000111','SERVICO AUTONOMO DE AGUA E ESGOTO','SAAE',null,'7574136410','contabil@saaevalenca.com.br','RUA GENERAL CAMARA, 75','CENTRO','VALENCA','BA','45400-000'),
('C01337','09539144000195','PROJECTOR ENGENHARIA E INSTALACOES LTDA','PROJECTOR','708.165.399.110','1938444111','newton@projector.com.br','RUA LUIZ SPIANDORELLI NETO (LULA), 30 - CONJ 608/609','LOTEAMENTO PAIQUERE','VALINHOS','SP','13271-570'),
('C01338','62472070000108','CONSORCIO POSSEBON/UPE/CPL - EPC 13','CONSORCIO POSSEBON/UPE/CPL','15919965','4132266834','possebom@possebom.com.br','AVENIDA VINTE E DOIS DE MAIO, 5990 - BLOCO 02 SALA 102','CENTRO','ITABORAI','RJ','24800-065'),
('C01339','16997428000190','LOTEAMENTO ARVORE TARUMA LTDA','LOTEAMENTO ARVORE TARUMA',null,'6533118300','financeiro@tarumatga.com.br','AVENIDA VEREADOR NILO TORRES, 651W - SALA 05','SANTA LUCIA','TANGARA DA SERRA','MT','78304-000'),
('C01341','39469291002060','ANDRADE GUTIERREZ CONSTRUCOES E SERVICOS S.A','ANDRADE GUTIERREZ CONSTRUCOES',null,'3132906700','procuracoes@agnet.com.br','RODOVIA MG-030, S/N - KM 54','HONORIO BICALHO','NOVA LIMA','MG','34012-640');
