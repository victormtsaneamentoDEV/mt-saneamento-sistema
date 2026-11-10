"use client";

import { useRouter } from "next/navigation";
import { SeletorProduto } from "@/components/seletor-produto";

export function EscolherProduto({ tipo }: { tipo: string }) {
  const router = useRouter();
  return (
    <SeletorProduto
      autoFocus
      aoEscolher={(p) => router.replace(`/estoque/lancar?codigo=${encodeURIComponent(p.codigo)}&tipo=${tipo}`)}
    />
  );
}
