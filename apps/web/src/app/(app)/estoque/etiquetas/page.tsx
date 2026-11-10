import type { Metadata } from "next";
import { Titulo } from "@/components/ui";
import { listarCategorias } from "@/lib/estoque";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { FormEtiquetas } from "./form";

export const metadata: Metadata = { title: "Etiquetas" };
export const dynamic = "force-dynamic";

export default async function Etiquetas({ searchParams }: { searchParams: Promise<{ codigos?: string }> }) {
  await exigirSessaoAtiva();
  const sp = await searchParams;
  const categorias = await listarCategorias();
  return (
    <>
      <Titulo voltar="/estoque">Etiquetas com código de barras</Titulo>
      <p className="mb-4 text-sm text-texto-suave">
        Folha A4 com 24 etiquetas (70 × 37 mm). Serve em folha adesiva desse tamanho ou em papel comum, recortando. Cada etiqueta tem o código do produto em código de barras:
        é só ler com a câmera (botão “Ler código”) ou com um leitor USB para abrir o produto ou lançar.
      </p>
      <FormEtiquetas categorias={categorias.map((c) => ({ id: c.id, nome: c.nome }))} codigosIniciais={sp.codigos ?? ""} />
    </>
  );
}
