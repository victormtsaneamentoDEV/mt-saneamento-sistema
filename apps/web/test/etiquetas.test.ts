import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BarcodeFormat, BinaryBitmap, DecodeHintType, HybridBinarizer, MultiFormatReader, RGBLuminanceSource } from "@zxing/library";
import { describe, expect, it } from "vitest";
import { gerarPdfEtiquetas } from "@/lib/etiquetas/pdf";

function temPdftoppm() {
  try {
    execFileSync("pdftoppm", ["-v"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

/** Lê um PGM (P5) gerado pelo pdftoppm. */
function lerPgm(buf: Buffer) {
  const txt = buf.subarray(0, 64).toString("latin1");
  const m = /^P5\s+(\d+)\s+(\d+)\s+(\d+)\s/.exec(txt)!;
  const [w, h] = [Number(m[1]), Number(m[2])];
  return { w, h, px: new Uint8ClampedArray(buf.subarray(m[0].length, m[0].length + w * h)) };
}

/** Recorta uma etiqueta da folha e decodifica com o zxing (leitor independente do nosso gerador). */
function lerEtiqueta(img: { w: number; h: number; px: Uint8ClampedArray }, col: number, lin: number) {
  const cw = Math.floor(img.w / 3);
  const ch = Math.floor(img.h / 8);
  const recorte = new Uint8ClampedArray(cw * ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) recorte[y * cw + x] = img.px[(lin * ch + y) * img.w + col * cw + x]!;
  const leitor = new MultiFormatReader();
  leitor.setHints(new Map<DecodeHintType, unknown>([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.CODE_128]], [DecodeHintType.TRY_HARDER, true]]));
  return leitor.decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(recorte, cw, ch)))).getText();
}

describe("etiquetas com código de barras", () => {
  it.runIf(temPdftoppm())("o código de barras impresso é lido de volta (Code 128)", async () => {
    const codigos = ["CURVAC1-0339", "dea87872", "JDTA-0001", "TFL.10/16 100"];
    const pdf = await gerarPdfEtiquetas(codigos.map((c) => ({ codigo: c, descricao: `PRODUTO ${c} COM DESCRIÇÃO LONGA PARA TESTAR QUEBRA`, unidade: "UN", marca: "PAM" })), 1);
    const d = mkdtempSync(join(tmpdir(), "etq-"));
    writeFileSync(join(d, "e.pdf"), pdf);
    execFileSync("pdftoppm", ["-r", "200", "-gray", "-f", "1", "-l", "1", join(d, "e.pdf"), join(d, "p")]);
    const arq = execFileSync("ls", [d]).toString().split("\n").find((f) => f.endsWith(".pgm"))!;
    const img = lerPgm(readFileSync(join(d, arq)));
    // pular = 1 → a 1ª etiqueta fica em branco; as 4 seguintes são os códigos.
    const lidos = [lerEtiqueta(img, 1, 0), lerEtiqueta(img, 2, 0), lerEtiqueta(img, 0, 1), lerEtiqueta(img, 1, 1)];
    expect(lidos).toEqual(codigos);
  });
});
