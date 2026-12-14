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
      "No Android (Chrome), abra o sistema, toque nos 3 pontinhos e escolha “Instalar app” ou “Adicionar à tela inicial”.",
      "No iPhone (Safari), toque em Compartilhar e depois em “Adicionar à Tela de Início”.",
      "Pronto: é só abrir pelo ícone da MT, como qualquer aplicativo.",
      "Quer receber os avisos no celular? Vá em Mais, Notificações no celular, e toque em “Ativar neste aparelho”.",
    ],
  },
  {
    id: "vendas",
    titulo: "Vendas",
    papeis: ["vendas", "gerente", "admin"],
    passos: [
      "Para começar um orçamento, vá em Orçamentos, toque em Novo e escolha o cliente (ou cadastre um).",
      "Clientes (no computador, abaixo de Orçamentos; no celular, em Mais): busque, abra a ficha para corrigir os dados ou toque em Novo cliente. Digite o CNPJ e use “Consultar CNPJ na Receita” para achar a razão social.",
      "Para pedir à PAM: Estoque, Compras, Pedido de compra PAM. Os itens acabando já aparecem; ponha as quantidades, gere e baixe o Excel ou o PDF.",
      "Coloque os itens pela busca (tabelas e estoque), por Tubo fabricado, Item avulso, Importar planilha ou Montar com IA.",
      "O preço já vem calculado: custo mais impostos, frete, despesas, comissão e o lucro de 10%, arredondado para cima.",
      "Para dar desconto, use “Desconto para todos” ou abra o item. Vai até 5% e cada item mantém o seu multiplicador.",
      "Confira as condições, abra o PDF e mande para o cliente. Depois marque “Marcar como enviado”.",
      "Cliente fechou? Toque em “Aprovado (vendeu)”. O pedido abre sozinho e o que tem em estoque já fica reservado.",
      "No pedido: Vendido (Vendas define de onde sai cada item; o estoque já fica reservado) → Separação (Estoque) → Fabricação (Fábrica, só se tem item a fabricar) → Paletização → Enviado (os itens saem do estoque no nome do cliente) → Entregue. Cada etapa avisa o próximo setor no celular. O Financeiro confere sem travar; o pagamento fica na aba Pagamento.",
      "Errou o orçamento? Use “Apagar orçamento feito errado”. Precisa mudar um que já foi enviado? Use “Nova versão”.",
      "Licitações: em Mais, Licitações, aparecem os editais do PNCP com tubos e tocos flangeados de ferro fundido (a busca roda sozinha de manhã e no começo da tarde). Marque “Tenho interesse” ou “Descartar”.",
      "Achou um produto com nome, DN ou valor errado? Abra o produto no Estoque e toque em Ajuste. O valor antigo fica guardado no histórico.",
    ],
  },
  {
    id: "estoque",
    titulo: "Estoque",
    papeis: ["estoque", "gerente", "admin"],
    passos: [
      "Para lançar, use Entrada ou Saída no Início (ou Estoque, Lançar): escolha o produto, a marca e a quantidade.",
      "Pediu mercadoria ao fornecedor? Em Estoque, Compras, registre o pedido: fica \"a caminho\". Quando chegar, abra a compra, confira as quantidades, coloque a NF e toque em Lançar entrada.",
      "Chegou mercadoria com vários itens? Use Estoque, Em lote, e lance tudo de uma vez.",
      "No fim do dia, abra a Conferência do dia, confira os lançamentos e marque como conferido.",
      "Para corrigir a quantidade de um produto, abra o produto e toque em Ajuste. Sempre escreva o motivo.",
      "Para ver uma marca só, escolha a marca no Estoque. Cada linha mostra o saldo dela e os botões Entrada e Saída, que já abrem com essa marca marcada.",
      "Fez a contagem numa planilha? Em Estoque, Importar planilha: suba o arquivo, confira o que muda e grave. O saldo fica igual ao contado.",
      "Na contagem geral, use Inventário: conte por produto e marca e finalize. O sistema faz os ajustes sozinho.",
      "O que já foi vendido aparece como “reservado” na ficha do produto. A saída é lançada sozinha quando o pedido é marcado como “Enviado”.",
      "Ficou sem internet? Use “Lançar sem internet” (aparece na faixa amarela). Os lançamentos ficam guardados e sobem sozinhos quando a internet volta.",
    ],
  },
  {
    id: "financeiro",
    titulo: "Financeiro",
    papeis: ["financeiro", "gerente", "admin"],
    passos: [
      "Quando um pedido é confirmado, você recebe um aviso: é hora de cobrar a entrada.",
      "No pedido, abra Pagamento, confira a entrada e as parcelas e marque “Recebido” quando o dinheiro cair.",
      "Em Relatórios, Contas a receber mostra o que está vencido e o que vence mês a mês (em PDF ou Excel).",
    ],
  },
  {
    id: "chefe",
    titulo: "Gerência",
    papeis: ["gerente", "admin", "leitura"],
    passos: [
      "O Início mostra o vendido no mês, as vendas dos últimos 12 meses, os orçamentos, o ranking dos vendedores, os pedidos, o que há para receber e o valor em estoque. As setas trocam o mês.",
      "Em Mais, Relatórios, você tem o resumo geral, o estoque por categoria, a compra sugerida, as movimentações, as vendas por vendedor e as contas a receber.",
      "Para achar qualquer coisa, use a lupa (ou a tecla /): produto, número de orçamento ou pedido, ou cliente.",
    ],
  },
  {
    id: "admin",
    titulo: "Administrador",
    papeis: ["admin"],
    passos: [
      "Em Mais, Usuários, libere quem se cadastrou e escolha o papel de cada um. Ali também dá para ajustar o número inicial das propostas de cada vendedor.",
      "Em Mais, Tabelas de preço, mande a planilha nova da PAM ou da Angolini, confira as diferenças e aplique.",
      "Em Mais, Backup, baixe de vez em quando a cópia completa em Excel. A cópia diária automática fica guardada no GitHub.",
    ],
  },
];

export function secoesPara(papel: Papel): { minhas: SecaoGuia[]; outras: SecaoGuia[] } {
  const minha = (s: SecaoGuia) => s.papeis === "todos" || s.papeis.includes(papel);
  return { minhas: GUIA.filter(minha), outras: GUIA.filter((s) => !minha(s)) };
}
