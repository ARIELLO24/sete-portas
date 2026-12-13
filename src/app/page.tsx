import Link from "next/link";
import { Backdrop } from "@/components/atmosphere/backdrop";
import { SiteFooter, SiteHeader } from "@/components/layout/site-header";
import { buttonClasses } from "@/components/ui/button";
import { ContinueLink } from "@/features/home/continue-link";
import { EndingsProgress } from "@/features/home/endings-progress";
import { HeroShowcase } from "@/features/home/hero-showcase";
import { SavedGames } from "@/features/home/saved-games";
import { SCENARIOS } from "@/scenarios";

const STEPS = [
  {
    title: "Escolhas com consequência",
    text: "O motor registra pistas, objetos, relações e decisões irreversíveis. O que você faz no primeiro capítulo pesa no último.",
  },
  {
    title: "Escreva a sua própria ação",
    text: "Além das três sugestões, descreva o que quer fazer. O narrador interpreta e responde dentro das regras daquele mundo.",
  },
  {
    title: "Narrador demonstrativo",
    text: "Nesta versão, o narrador combina trechos escritos à mão com regras determinísticas — sem IA, sem custo e sem cadastro. A integração com IA generativa está planejada e usará o mesmo contrato validado.",
  },
];

const totalEndings = SCENARIOS.reduce((sum, s) => sum + s.endings.length, 0);

export default function Home() {
  return (
    <>
      {/* Hero em tela cheia: cinco janelas para cinco mundos */}
      <section className="film-grain relative isolate flex min-h-[100svh] flex-col overflow-hidden" aria-labelledby="hero-titulo">
        <HeroShowcase scenarios={SCENARIOS.map(({ id, title, accent }) => ({ id, title, accent }))} />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-gradient-to-t from-bg via-bg/70 to-transparent" />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_75%,rgb(10_10_11/0.8),transparent_60%)]" />

        <SiteHeader overlay />

        <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-end px-5 pb-16 pt-[calc(3.5rem+40svh+0.5rem)] sm:px-8 md:pb-20 md:pt-32 lg:pb-28 [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_p]:pointer-events-auto">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-white/70">
            Aventuras interativas · {SCENARIOS.length} universos · {totalEndings} finais
          </p>
          <h1
            id="hero-titulo"
            className="mt-5 max-w-3xl font-display text-[3.4rem] font-medium leading-[0.95] tracking-tight text-balance text-white sm:text-[5.5rem] lg:text-[7rem]"
          >
            Toda escolha deixa rastro.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75 text-pretty">
            Atravesse a névoa de uma cidade portuária, o silêncio de uma estação em órbita, a intriga de uma vila nas
            montanhas, a chuva de um caso sem solução e a luz de um vale encantado. O mundo lembra de cada passo.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a href="#universos" className={buttonClasses("primary", "lg")}>
              Escolher um universo
            </a>
            <ContinueLink />
          </div>
          <p className="mt-6 font-mono text-xs text-white/50">
            Modo demonstrativo · funciona sem IA, sem conta e sem conexão com servidores
          </p>
        </div>
      </section>

      <main id="conteudo" className="flex-1">
        {/* Universos em faixas cinematográficas */}
        <section id="universos" aria-labelledby="universos-titulo" className="scroll-mt-4 pt-20">
          <div className="mx-auto flex max-w-6xl items-end justify-between gap-6 px-5 sm:px-8">
            <h2 id="universos-titulo" className="font-display text-5xl font-medium sm:text-6xl">
              Universos
            </h2>
            <p className="hidden max-w-xs text-right text-sm text-muted sm:block">
              Cinco portas já estão abertas. Cada uma leva a uma história original, com capítulos, personagens e finais próprios.
            </p>
          </div>
          <ol className="mt-12">
            {SCENARIOS.map((scenario, index) => (
              <li
                key={scenario.id}
                className="offscreen-skip group relative isolate overflow-hidden border-t border-line"
                style={{ "--accent": scenario.accent } as React.CSSProperties}
              >
                <div className="absolute inset-0 -z-10 transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none">
                  <Backdrop scenarioId={scenario.id} />
                </div>
                <div className="cine-fade-b absolute inset-0 -z-10 sm:hidden" />
                <div className="cine-fade-l absolute inset-0 -z-10 hidden sm:block" />
                <div className="mx-auto flex min-h-[26rem] max-w-6xl flex-col justify-end px-5 py-10 sm:min-h-[30rem] sm:justify-center sm:px-8">
                  <div className="max-w-xl">
                    <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
                      {String(index + 1).padStart(2, "0")} · {scenario.setting}
                    </p>
                    <h3 className="mt-3 font-display text-4xl font-medium leading-none tracking-tight sm:text-6xl">
                      <Link
                        href={`/aventuras/${scenario.id}`}
                        className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-4 focus-visible:after:outline-accent"
                      >
                        {scenario.title}
                      </Link>
                    </h3>
                    <p className="mt-4 text-lg leading-relaxed text-text/85">{scenario.tagline}</p>
                    <p className="mt-5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted">
                      <span>{scenario.chapters.length} capítulos</span>
                      <span>{scenario.traits.length} ofícios</span>
                      <EndingsProgress scenarioId={scenario.id} total={scenario.endings.length} />
                    </p>
                    <span
                      aria-hidden
                      className="mt-7 inline-flex items-center gap-2 border-b border-accent/60 pb-1 text-sm text-accent transition-all duration-300 group-hover:gap-4"
                    >
                      Entrar neste universo <span>→</span>
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <p className="mx-auto max-w-6xl px-5 py-6 text-sm text-faint sm:px-8">
            Cenário personalizado e editor de universos estão planejados para uma próxima versão.
          </p>
        </section>

        {/* Partidas */}
        <section id="partidas" aria-labelledby="partidas-titulo" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-20 sm:px-8">
          <h2 id="partidas-titulo" className="font-display text-5xl font-medium">
            Partidas salvas
          </h2>
          <SavedGames />
        </section>

        {/* Como funciona */}
        <section id="como-funciona" aria-labelledby="como-titulo" className="mx-auto max-w-6xl scroll-mt-8 px-5 pb-24 pt-8 sm:px-8">
          <h2 id="como-titulo" className="font-display text-5xl font-medium">
            Como funciona
          </h2>
          <ol className="mt-10 grid gap-10 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="border-t border-line pt-6">
                <span className="font-mono text-xs text-faint">{String(index + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 text-lg font-medium">{step.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
