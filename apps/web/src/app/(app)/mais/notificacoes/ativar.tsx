"use client";

import { useEffect, useState, useTransition } from "react";
import { BellOff, BellRing } from "lucide-react";
import { Aviso, Botao, Cartao } from "@/components/ui";
import { removerInscricao, salvarInscricao, testarNotificacao } from "./acoes";

function chaveParaBytes(base64: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const bin = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function nomeAparelho(): string {
  const ua = navigator.userAgent;
  const so = /iPhone|iPad/.test(ua)
    ? "iPhone/iPad"
    : /Android/.test(ua)
      ? "Android"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac/.test(ua)
          ? "Mac"
          : "Aparelho";
  const nav = /Edg\//.test(ua)
    ? "Edge"
    : /Chrome\//.test(ua)
      ? "Chrome"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Safari\//.test(ua)
          ? "Safari"
          : "navegador";
  return `${so} · ${nav}`;
}

export function AtivarNotificacoes(p: {
  chavePublica: string;
  configurado: boolean;
  ehAdmin: boolean;
  aparelhos: Array<{ aparelho: string; desde: string }>;
}) {
  const [estado, setEstado] = useState<
    | "carregando"
    | "sem-suporte"
    | "iphone-instalar"
    | "ativo"
    | "inativo"
    | "bloqueado"
  >("carregando");
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(
    null,
  );
  const [ocupado, iniciar] = useTransition();

  useEffect(() => {
    (async () => {
      const ios = /iPhone|iPad/.test(navigator.userAgent);
      const instalado =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as { standalone?: boolean }).standalone;
      if (!("serviceWorker" in navigator) || !("PushManager" in window))
        return setEstado(ios && !instalado ? "iphone-instalar" : "sem-suporte");
      if (Notification.permission === "denied") return setEstado("bloqueado");
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      setEstado(sub ? "ativo" : "inativo");
    })().catch(() => setEstado("sem-suporte"));
  }, []);

  function ativar() {
    setMsg(null);
    iniciar(async () => {
      try {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") {
          setEstado(perm === "denied" ? "bloqueado" : "inativo");
          return;
        }
        const reg =
          (await navigator.serviceWorker.getRegistration()) ??
          (await navigator.serviceWorker.register("/sw.js"));
        await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: chaveParaBytes(p.chavePublica),
        });
        const r = await salvarInscricao(sub.toJSON() as never, nomeAparelho());
        if (r.erro) throw new Error(r.erro);
        setEstado("ativo");
        setMsg({ tipo: "ok", texto: "Notificações ativadas neste aparelho." });
      } catch (e) {
        setMsg({
          tipo: "erro",
          texto: (e as Error).message || "Não deu para ativar. Tente de novo.",
        });
      }
    });
  }

  function desativar() {
    setMsg(null);
    iniciar(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await removerInscricao(sub.endpoint);
        await sub.unsubscribe();
      }
      setEstado("inativo");
      setMsg({ tipo: "ok", texto: "Notificações desativadas neste aparelho." });
    });
  }

  if (!p.configurado)
    return (
      <Aviso tipo="erro">
        As notificações ainda não foram ligadas no servidor.{" "}
        {p.ehAdmin
          ? "Falta colocar as chaves NEXT_PUBLIC_VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY nas variáveis de ambiente da Vercel (veja o guia)."
          : "Avise o administrador."}
      </Aviso>
    );

  return (
    <div className="space-y-4">
      <Cartao className="space-y-3 p-4">
        {estado === "carregando" ? (
          <p className="text-sm text-texto-suave">Verificando este aparelho…</p>
        ) : null}
        {estado === "sem-suporte" ? (
          <Aviso tipo="erro">
            Este navegador não aceita notificações. No celular, use o Chrome
            (Android) ou o app instalado (iPhone).
          </Aviso>
        ) : null}
        {estado === "iphone-instalar" ? (
          <Aviso>
            No iPhone, primeiro instale o sistema: no Safari, toque em{" "}
            <strong>Compartilhar</strong> →{" "}
            <strong>Adicionar à Tela de Início</strong>. Depois abra pelo ícone
            e volte aqui.
          </Aviso>
        ) : null}
        {estado === "bloqueado" ? (
          <Aviso tipo="erro">
            As notificações foram bloqueadas para este site. Libere nas
            configurações do navegador (cadeado ao lado do endereço →
            Notificações) e volte aqui.
          </Aviso>
        ) : null}
        {estado === "inativo" ? (
          <Botao
            type="button"
            onClick={ativar}
            disabled={ocupado}
            className="w-full"
          >
            <BellRing className="size-4" aria-hidden />{" "}
            {ocupado ? "Ativando…" : "Ativar neste aparelho"}
          </Botao>
        ) : null}
        {estado === "ativo" ? (
          <>
            <p className="text-sm font-semibold text-ok">
              Ativado neste aparelho.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Botao
                type="button"
                variante="secundario"
                disabled={ocupado}
                onClick={() =>
                  iniciar(async () => {
                    const r = await testarNotificacao();
                    setMsg(
                      r.erro
                        ? { tipo: "erro", texto: r.erro }
                        : { tipo: "ok", texto: r.ok! },
                    );
                  })
                }
              >
                Enviar teste
              </Botao>
              <Botao
                type="button"
                variante="secundario"
                disabled={ocupado}
                onClick={desativar}
              >
                <BellOff className="size-4" aria-hidden /> Desativar
              </Botao>
            </div>
          </>
        ) : null}
        {msg ? <Aviso tipo={msg.tipo}>{msg.texto}</Aviso> : null}
      </Cartao>
      {p.aparelhos.length ? (
        <Cartao className="divide-y divide-borda">
          <p className="px-4 py-2 text-sm font-semibold">
            Seus aparelhos ativados
          </p>
          {p.aparelhos.map((a, i) => (
            <p key={i} className="px-4 py-2 text-sm">
              {a.aparelho}{" "}
              <span className="text-texto-suave">
                · desde{" "}
                {new Date(a.desde).toLocaleDateString("pt-BR", {
                  timeZone: "America/Cuiaba",
                })}
              </span>
            </p>
          ))}
        </Cartao>
      ) : null}
    </div>
  );
}
