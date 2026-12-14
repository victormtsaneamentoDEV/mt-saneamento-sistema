-- Esteira do pedido por setor (Victor, 14/12/2026): papel Fábrica e as etapas Fabricação e Paletização.
-- (Valores de enum ficam numa migração própria: só podem ser usados depois de gravados.)
alter type public.papel add value if not exists 'fabrica' after 'estoque';
alter type public.etapa_pedido add value if not exists 'FABRICACAO' after 'CONFERENCIA';
alter type public.etapa_pedido add value if not exists 'PALETIZADO' after 'FABRICACAO';
