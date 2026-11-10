export default function LayoutPublico({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col bg-gradient-to-br from-marca-clara to-marca-forte px-4 py-10">
      <div className="mx-auto w-full max-w-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="MT Saneamento" className="mx-auto mb-8 h-12 w-auto brightness-0 invert" />
        <div className="rounded-2xl bg-superficie p-6 shadow-xl">{children}</div>
      </div>
    </main>
  );
}
