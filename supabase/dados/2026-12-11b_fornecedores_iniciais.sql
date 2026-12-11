-- JÁ APLICADO em 11/12/2026: fornecedores do print do WhatsApp do Victor (contatos compartilhados; o print não mostra
-- os números — preencher o celular na ficha).
insert into public.fornecedores (nome, contato, materiais, observacoes)
select v.* from (values
  ('ALEA', 'CHRISTIAN', 'TAMPÕES E GRELHAS', null),
  ('MP VÁLVULAS', 'MARCELO', 'VÁLVULAS DE RETENÇÃO E BORBOLETA WAFER, RETENÇÃO FECHAMENTO RÁPIDO', null),
  ('APOLO TUBOS', 'LETÍCIA (REPRESENTANTE)', 'TUBOS GALVANIZADOS E AÇO CARBONO PRETO', 'NÃO VENDE POUCAS QUANTIDADES.'),
  ('SUPERTEC', 'FERNANDO', 'CONEXÕES GALVANIZADAS, VÁLVULAS, ESPIGÃO, TUBOS GALVANIZADOS E AÇO CARBONO',
   'POUCAS QUANTIDADES E PRONTA ENTREGA; VALOR ALTO PARA GRANDE QUANTIDADE.')) v(nome, contato, materiais, observacoes)
where not exists (select 1 from public.fornecedores f where upper(f.nome) = upper(v.nome) and f.excluido_em is null);
