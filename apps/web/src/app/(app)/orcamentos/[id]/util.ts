import { montarDadosProposta } from "@/lib/orcamentos";

export { calcularLinhas, nomeArquivo } from "@/lib/proposta/dados";

/** Mesmo que montarDadosProposta (ponto único para a tela e o PDF). */
export const montarDadosPropostaSeguro = montarDadosProposta;
