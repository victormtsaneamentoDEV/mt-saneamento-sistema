"use client";

import { useEffect, useRef, useState } from "react";
import { ScanBarcode, X } from "lucide-react";
import { cx } from "./ui";

type Detector = { detect: (v: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> };
declare global {
  interface Window {
    BarcodeDetector?: new (o: { formats: string[] }) => Detector;
  }
}

/**
 * Botão "Ler código": abre a câmera e devolve o texto do código de barras (Code 128 das etiquetas,
 * EAN dos fabricantes ou QR). Usa o leitor nativo do aparelho quando existe (Android/Chrome) e,
 * nos outros (iPhone), uma biblioteca que só é baixada quando o botão é tocado.
 * Leitor USB/Bluetooth não precisa disto: ele "digita" o código no campo de busca.
 */
export function LeitorCodigo({ aoLer, rotulo = "Ler código", className }: { aoLer: (texto: string) => void; rotulo?: string; className?: string }) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        aria-label={rotulo || "Ler código de barras com a câmera"}
        title="Ler código de barras com a câmera"
        className={cx("inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-borda bg-superficie px-3 text-sm font-semibold", className)}
      >
        <ScanBarcode className="size-5" aria-hidden />
        {rotulo ? <span>{rotulo}</span> : null}
      </button>
      {aberto ? (
        <Camera
          fechar={() => setAberto(false)}
          aoLer={(t) => {
            setAberto(false);
            aoLer(t);
          }}
        />
      ) : null}
    </>
  );
}

function Camera({ fechar, aoLer }: { fechar: () => void; aoLer: (t: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let parar = () => {};
    let acabou = false;
    const lido = (t: string) => {
      if (acabou) return;
      acabou = true;
      navigator.vibrate?.(80);
      parar();
      aoLer(t.trim());
    };

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setErro("Este navegador não libera a câmera. Digite o código ou use um leitor USB.");
        return;
      }
      try {
        if (window.BarcodeDetector) {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
          parar = () => stream.getTracks().forEach((t) => t.stop());
          if (acabou) return parar();
          video.current!.srcObject = stream;
          await video.current!.play();
          const det = new window.BarcodeDetector({ formats: ["code_128", "ean_13", "ean_8", "code_39", "qr_code"] });
          const loop = async () => {
            if (acabou) return;
            try {
              const r = await det.detect(video.current!);
              if (r[0]?.rawValue) return lido(r[0].rawValue);
            } catch {
              /* quadro ainda não pronto */
            }
            setTimeout(loop, 150);
          };
          void loop();
        } else {
          const { BrowserMultiFormatReader } = await import("@zxing/browser");
          const leitor = new BrowserMultiFormatReader();
          const ctrl = await leitor.decodeFromConstraints({ video: { facingMode: "environment" } }, video.current!, (r) => {
            if (r) lido(r.getText());
          });
          parar = () => ctrl.stop();
          if (acabou) parar();
        }
      } catch (e) {
        const nome = (e as Error).name;
        setErro(
          nome === "NotAllowedError"
            ? "A câmera foi bloqueada. Libere o acesso à câmera para este site nas configurações do navegador."
            : nome === "NotFoundError"
              ? "Nenhuma câmera encontrada neste aparelho."
              : "Não foi possível abrir a câmera.",
        );
      }
    })();
    return () => {
      acabou = true;
      parar();
    };
  }, [aoLer]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Ler código de barras" className="fixed inset-0 z-50 flex flex-col bg-black">
      <div className="flex items-center justify-between p-3 text-white">
        <p className="text-sm font-medium">Aponte para o código de barras</p>
        <button type="button" onClick={fechar} aria-label="Fechar" className="inline-flex size-11 items-center justify-center rounded-full bg-white/15">
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div className="relative flex-1">
        <video ref={video} className="absolute inset-0 size-full object-cover" playsInline muted />
        <div className="pointer-events-none absolute inset-x-8 top-1/2 h-32 -translate-y-1/2 rounded-2xl border-4 border-white/80" aria-hidden />
      </div>
      {erro ? <p className="bg-perigo p-4 text-center text-sm text-white">{erro}</p> : null}
    </div>
  );
}
