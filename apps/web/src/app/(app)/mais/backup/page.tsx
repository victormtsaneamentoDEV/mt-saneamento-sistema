import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DatabaseBackup } from "lucide-react";
import { Cartao, Titulo } from "@/components/ui";
import { exigirSessaoAtiva } from "@/lib/sessao";

export const metadata: Metadata = { title: "Backup" };

export default async function Backup() {
  const s = await exigirSessaoAtiva();
  if (s.papel !== "admin") redirect("/mais");
  return (
    <>
      <Titulo voltar="/mais">Backup</Titulo>
      <Cartao className="mb-4 space-y-3 p-4">
        <h2 className="font-semibold">Cópia completa em Excel</h2>
        <p className="text-sm text-texto-suave">
          Uma planilha com uma aba para cada parte do sistema: estoque e saldos, produtos, custos, todos os movimentos, clientes, orçamentos, pedidos, pagamentos, usuários.
          Guarde no Drive ou no computador (por exemplo, uma vez por semana).
        </p>
        <a href="/mais/backup/arquivo" className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-marca text-sm font-semibold text-sobre-marca">
          <DatabaseBackup className="size-4" aria-hidden /> Baixar cópia completa
        </a>
      </Cartao>
      <Cartao className="space-y-2 p-4 text-sm">
        <h2 className="font-semibold">Cópia automática diária</h2>
        <p className="text-texto-suave">
          Todo dia, de madrugada, o GitHub faz uma cópia do banco inteiro (formato do próprio banco, para restaurar tudo se precisar) e guarda por 30 dias, em
          “Actions → Backup diário” no repositório. Para ligar, é preciso colocar uma vez a senha do banco nos segredos do repositório (passo a passo no guia do
          administrador).
        </p>
      </Cartao>
    </>
  );
}
