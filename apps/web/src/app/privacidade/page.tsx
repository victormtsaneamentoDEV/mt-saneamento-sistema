import type { Metadata } from "next";
import Link from "next/link";
import { EMPRESA } from "@/lib/proposta/dados";

export const metadata: Metadata = { title: "Privacidade" };

/** Data da última revisão deste aviso (atualize junto com docs/lgpd.md). */
const REVISADO_EM = "11/11/2026";

/**
 * Aviso de privacidade (LGPD, art. 9º). Página aberta, sem login.
 * O texto espelha o registro das operações em docs/lgpd.md: mudou um, mude o outro.
 */
export default function Privacidade() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 text-sm leading-relaxed text-texto">
      <Link href="/entrar" className="text-xs font-semibold text-marca underline-offset-2 hover:underline">
        ← Voltar
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Aviso de privacidade</h1>
      <p className="mt-1 text-xs text-texto-suave">Sistema interno da MT Saneamento · revisado em {REVISADO_EM}</p>

      <Secao titulo="Quem cuida dos dados">
        <p>
          {EMPRESA.razao} (MT Saneamento), CNPJ {EMPRESA.cnpj}, {EMPRESA.endereco}, {EMPRESA.bairro}, {EMPRESA.cidade}. É a
          controladora dos dados tratados neste sistema, que é de uso interno da empresa (estoque, orçamentos e pedidos).
        </p>
        <p>
          Para qualquer pedido sobre seus dados, fale com a gente pelo e-mail{" "}
          <a className="font-semibold text-marca" href={`mailto:${EMPRESA.email}?subject=Privacidade%20-%20dados%20pessoais`}>
            {EMPRESA.email}
          </a>{" "}
          ou pelo telefone {EMPRESA.telefone}.
        </p>
      </Secao>

      <Secao titulo="Que dados guardamos e para quê">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <b>Funcionários que usam o sistema:</b> nome, e-mail, celular, papel na empresa e o registro do que cada um fez (quem
            lançou, alterou ou aprovou). Servem para dar acesso, montar as propostas com os dados do vendedor e manter a
            rastreabilidade do estoque e dos pedidos. Base legal: execução do contrato de trabalho e legítimo interesse da empresa
            (segurança e controle).
          </li>
          <li>
            <b>Clientes e contatos de clientes:</b> razão social, CNPJ/CPF, inscrição estadual, endereço, nome do contato, telefone e
            e-mail, além dos orçamentos e pedidos. Servem para fazer propostas, vender, entregar e emitir documentos. Base legal:
            procedimentos preliminares e execução de contrato, e cumprimento de obrigação legal (fiscal).
          </li>
          <li>
            <b>Aparelhos com notificação ligada:</b> o endereço técnico do aparelho para enviar avisos de pedidos. Só existe se a
            própria pessoa ativar, e é apagado quando ela desativa.
          </li>
        </ul>
        <p>Não usamos esses dados para propaganda, não vendemos e não compartilhamos com terceiros para fins próprios deles.</p>
      </Secao>

      <Secao titulo="Com quem os dados são compartilhados">
        <p>Só com os serviços que fazem o sistema funcionar, e apenas para isso:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Supabase: banco de dados e login, com servidores em São Paulo.</li>
          <li>Vercel: hospedagem do site, com servidores em São Paulo.</li>
          <li>GitHub: guarda do código e das cópias de segurança diárias (por 30 dias, em área privada).</li>
          <li>
            Anthropic (EUA): só quando um vendedor usa o botão “Montar com IA”. O texto ou arquivo do pedido do cliente é enviado
            para a IA ler e sugerir os itens. Os termos comerciais da Anthropic não permitem usar esses dados para treinar a IA.
          </li>
          <li>Google ou Apple: entregam as notificações no celular de quem ativou.</li>
        </ul>
        <p>Também podemos compartilhar com autoridades quando a lei exigir (por exemplo, fiscalização tributária).</p>
      </Secao>

      <Secao titulo="Por quanto tempo">
        <p>
          Orçamentos, pedidos e dados de clientes ficam guardados por pelo menos 5 anos, por causa das obrigações fiscais. O
          histórico de alterações é mantido pelo mesmo prazo. Quando um funcionário sai da empresa, o acesso é desligado no mesmo
          dia; o nome dele continua no histórico do que fez.
        </p>
      </Secao>

      <Secao titulo="Como protegemos">
        <p>
          Acesso só com login aprovado pelo administrador, permissões por função (por exemplo, só quem vende vê preços de custo),
          conexão criptografada, registro de todas as alterações e cópia de segurança diária.
        </p>
      </Secao>

      <Secao titulo="Seus direitos">
        <p>
          Você pode pedir para confirmar se temos seus dados, ver uma cópia, corrigir, atualizar, saber com quem compartilhamos e
          pedir a exclusão do que não for obrigatório guardar por lei. Responderemos em até 15 dias pelo e-mail acima. Se não ficar
          satisfeito, você também pode procurar a Autoridade Nacional de Proteção de Dados (ANPD).
        </p>
      </Secao>
    </main>
  );
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-6 space-y-2">
      <h2 className="text-base font-semibold">{titulo}</h2>
      {children}
    </section>
  );
}
