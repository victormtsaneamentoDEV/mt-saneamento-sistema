-- JÁ APLICADO em 11/12/2026: segundo print do WhatsApp do Victor (cartões sem número ficam sem telefone).
insert into public.fornecedores (nome, contato, materiais, email, telefone, celular, site, uf, observacoes)
select v.* from (values
  ('EURO SANEAMENTO', 'PABLO', 'MATERIAIS EM PEAD', null, null, null, null, null, null),
  ('AAGUA', 'MARCOS VINICIUS', 'MATERIAIS EM PVC', null, null, null, null, null, null),
  ('CONEFLANGE', 'ALIEL', 'CONEXÕES E FLANGES EM AÇO CARBONO', null, null, null, null, null, null),
  ('VALCAP', 'EDIVALDO BOTELHO SERRA (DEPARTAMENTO DE VENDAS)', 'VÁLVULA GUILHOTINA WAFER', 'vendas@valcap.com.br',
   '(11) 2480-0632', '(11) 94133-7765', null, 'SP', null),
  ('NETVAL', 'ROMUALDO ROCHA (DIRETORIA)', 'VÁLVULA GUILHOTINA WAFER (FABRICANTE)', 'romualdo@netval.com.br',
   '(11) 2486-2000', '(11) 99128-7023', 'www.netval.com.br', 'SP', 'NÚMEROS LIDOS DO CARTÃO DE VISITA (IMAGEM PEQUENA): CONFERIR.')
) v(nome, contato, materiais, email, telefone, celular, site, uf, observacoes)
where not exists (select 1 from public.fornecedores f where upper(f.nome) = upper(v.nome) and f.excluido_em is null);

-- JÁ APLICADO em 11/12/2026: cartão da Netval em tamanho grande — celular certo é (11) 99126-7023 (não 99128).
update public.fornecedores set celular = '(11) 99126-7023',
  observacoes = 'INDÚSTRIA E COMÉRCIO DE EQUIPAMENTOS INDUSTRIAIS LTDA. INSTAGRAM @NETVAL.', atualizado_em = now()
 where nome = 'NETVAL';
