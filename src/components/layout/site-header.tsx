import Link from "next/link";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`group inline-flex items-baseline gap-2 ${className}`} aria-label="Sete Portas, página inicial">
      <span aria-hidden className="h-2 w-2 translate-y-[-2px] rounded-full bg-accent transition-transform duration-200 group-hover:scale-125" />
      <span className="font-display text-2xl font-semibold tracking-tight">Sete Portas</span>
    </Link>
  );
}

export function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  return (
    <header className={overlay ? "absolute inset-x-0 top-0 z-10" : "border-b border-line/70"}>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Wordmark />
        <nav aria-label="Principal">
          <ul className={`flex items-center gap-1 text-sm sm:gap-4 ${overlay ? "text-white/75" : "text-muted"}`}>
            <li>
              <a href="#universos" className="rounded px-2 py-1 transition-colors hover:text-text">
                Universos
              </a>
            </li>
            <li>
              <a href="#partidas" className="rounded px-2 py-1 transition-colors hover:text-text">
                Partidas
              </a>
            </li>
            <li className="hidden sm:block">
              <a href="#como-funciona" className="rounded px-2 py-1 transition-colors hover:text-text">
                Como funciona
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line/70">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-sm text-faint sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>Sete Portas — projeto de portfólio. Histórias e personagens originais.</p>
        <p>As partidas ficam salvas apenas neste navegador.</p>
      </div>
    </footer>
  );
}
