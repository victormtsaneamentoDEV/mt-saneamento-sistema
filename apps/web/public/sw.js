/* Service worker da MT Saneamento: deixa o app instalável e abre "Lançar sem internet" quando não há conexão.
 * Não guarda páginas com dados (preços, clientes): só a casca estática e a página offline. */
const VERSAO = "mt-v2";
const PRECACHE = ["/offline", "/icone.png", "/logo.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Arquivos do Next com hash no nome: nunca mudam → cache primeiro (a página offline precisa deles).
  if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(
      caches.match(req).then(
        (r) =>
          r ||
          fetch(req).then((resp) => {
            if (resp.ok) {
              const copia = resp.clone();
              caches.open(VERSAO).then((c) => c.put(req, copia));
            }
            return resp;
          }),
      ),
    );
    return;
  }

  // Páginas: sempre da rede. Sem internet: a própria /offline vem do cache; qualquer outra página
  // REDIRECIONA para /offline (servir o conteúdo de /offline em outro endereço confunde o roteador do Next).
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).catch(async () => {
        const offline = await caches.match("/offline");
        if (url.pathname === "/offline") return offline || Response.error();
        return offline ? Response.redirect("/offline", 302) : new Response("Sem internet.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }),
    );
    return;
  }

  if (PRECACHE.includes(url.pathname)) {
    e.respondWith(caches.match(req).then((r) => r || fetch(req)));
  }
});

// Atualiza a página offline em segundo plano (pega a versão nova depois de um deploy).
self.addEventListener("message", (e) => {
  if (e.data === "atualizar-offline") {
    caches.open(VERSAO).then((c) => c.add("/offline")).catch(() => undefined);
  }
});

/* ------------- Notificações (push) ------------- */
self.addEventListener("push", (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch {
    d = { corpo: e.data ? e.data.text() : "" };
  }
  e.waitUntil(
    self.registration.showNotification(d.titulo || "MT Saneamento", {
      body: d.corpo || "",
      icon: "/icone.png",
      badge: "/icone.png",
      tag: d.tag,
      data: { url: d.url || "/pedidos/avisos" },
      lang: "pt-BR",
    }),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const destino = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((ws) => {
      for (const w of ws) {
        if ("focus" in w) {
          w.navigate(destino);
          return w.focus();
        }
      }
      return self.clients.openWindow(destino);
    }),
  );
});
