import type { Papel } from "./papeis";

/** Guia rápido por papel: passos curtos, na ordem em que a pessoa usa no dia a dia. */
export interface SecaoGuia {
  id: string;
  titulo: string;
  papeis: Papel[] | "todos";
  passos: string[];
}

export const GUIA: SecaoGuia[] = [
  {
    id: "instalar",
    titulo: "Instalar no celular",
    papeis: "todos",
    passos: [
      "Android (Chrome): abra o sistema, toque nos 3 pontinhos → “Instalar app” (ou “Adicionar à tela inicial”).",
      "iPhone (Safari): toque em Compartilhar → “Adicionar à Tela de Início”.",
      "Depois é só abrir pelo ícone da MT, como um aplicativo.",
      "Para receber avisos no celular: Mais → Notificações no celular → Ativar neste aparelho.",
    ],
  },
  {
    id: "vendas",
    titulo: "Vendas",
    papeis: ["vendas", "gerente", "admin"],
    passos: [
      "Orçamentos → Novo → escolha o cliente (ou cadastre) → adicione os itens (Tabelas/estoque, Tubo fabricado, Item avulso ou Importar planilha).",
      "Confira o preço (custo × multiplicador, arredondado para cima). Para dar desconto, baixe o multiplicador do item.",
      "Ver PDF / WhatsApp do cliente / Enviar para grupo → depois marque “Marcar como enviado”.",
      "Cliente fechou? “Aprovado (vendeu)”: abre o pedido e reserva o que tem no estoque.",
      "No pedido: Conferência (de onde sai cada item) → Confirmado → lance a entrada e marque “Recebido” → Pago → Enviado (NF e transportadora; o estoque é baixado sozinho) → Entregue.",
      "Errou o orçamento? “Apagar orçamento feito errado”. Precisa mudar um enviado? “Nova versão”.",
      "Nome, DN, categoria, mínimo ou valor de um produto errado? Estoque → produto → Ajuste → Cadastro / Valor (o valor antigo fica no histórico).",
    ],
  },
  {
    id: "estoque",
    titulo: "Estoque",
    papeis: ["estoque", "gerente", "admin"],
    passos: [
      "Estoque → Lançar (ou Entrada/Saída no Início) → produto → marca → quantidade → confirmar.",
      "Chegou mercadoria de vários itens? Estoque → Em lote.",
      "Fim do dia: Estoque → Conferência do dia → confira os lançamentos e marque como conferido.",
      "Corrigir quantidade de um produto: Estoque → produto → Ajuste → Ajuste (+), Ajuste (−) ou Trocar marca (sempre com motivo).",
      "Contagem geral: Estoque → Inventário → conte por produto e marca → finalize (o sistema lança os ajustes).",
      "Pedidos vendidos já aparecem como “reservado” na ficha do produto; a saída é lançada sozinha quando o vendedor marca “Enviado”.",
      "Sem internet: abra “Lançar sem internet” (aparece na faixa amarela ou em /offline). Os lançamentos ficam guardados e vão sozinhos quando a internet voltar.",
    ],
  },
  {
    id: "financeiro",
    titulo: "Financeiro",
    papeis: ["financeiro", "gerente", "admin"],
    passos: [
      "Você recebe um aviso quando um pedido é confirmado (hora de cobrar a entrada).",
      "No pedido → Pagamento: confira a entrada e as parcelas e marque “Recebido” quando cair.",
      "Relatórios → Contas a receber: o que está vencido e o que vence mês a mês (PDF ou Excel).",
    ],
  },
  {
    id: "chefe",
    titulo: "Gerência",
    papeis: ["gerente", "admin", "leitura"],
    passos: [
      "Início: vendido no mês, vendas dos 12 meses, orçamentos, ranking por vendedor, pedidos, a receber e valor em estoque. As setas trocam o mês.",
      "Mais → Relatórios: resumo geral, estoque por categoria, compra sugerida, movimentações, vendas por vendedor, contas a receber.",
      "Busca (lupa ou tecla /): produto, nº de orçamento/pedido ou cliente.",
    ],
  },
  {
    id: "admin",
    titulo: "Administrador",
    papeis: ["admin"],
    passos: [
      "Mais → Usuários: libere quem se cadastrou e escolha o papel (Vendas, Estoque, Financeiro…). Ajuste o número inicial das propostas de cada vendedor.",
      "Mais → Tabelas de preço: envie a planilha nova da PAM/Angolini, confira as diferenças e aplique.",
      "Mais → Backup: baixe a cópia completa em Excel de vez em quando. A cópia diária automática fica no GitHub (Actions).",
    ],
  },
];

export function secoesPara(papel: Papel): { minhas: SecaoGuia[]; outras: SecaoGuia[] } {
  const minha = (s: SecaoGuia) => s.papeis === "todos" || s.papeis.includes(papel);
  return { minhas: GUIA.filter(minha), outras: GUIA.filter((s) => !minha(s)) };
}
