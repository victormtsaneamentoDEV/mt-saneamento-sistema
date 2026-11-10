import { Cartao, Titulo } from "./ui";

export function EmBreve({ titulo, fase, itens }: { titulo: string; fase: string; itens: string[] }) {
  return (
    <>
      <Titulo>{titulo}</Titulo>
      <Cartao className="p-5">
        <p className="mb-3 text-sm text-texto-suave">Chega na {fase}:</p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {itens.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </Cartao>
    </>
  );
}
