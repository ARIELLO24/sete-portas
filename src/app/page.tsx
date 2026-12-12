import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/layout/site-header";
import { buttonClasses } from "@/components/ui/button";
import { ContinueLink } from "@/features/home/continue-link";
import { EndingsProgress } from "@/features/home/endings-progress";
import { SavedGames } from "@/features/home/saved-games";
import { SCENARIOS } from "@/scenarios";
import { nevoeiro } from "@/scenarios/nevoeiro";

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

export default function Home() {
  const preview = nevoeiro.start.intro.split("\n\n")[0];
  const previewChoices = nevoeiro.storylets.filter((s) => s.at === "cais" && s.kind !== "move").slice(0, 2);

  return (
    <>
      <SiteHeader />
      <main id="conteudo" className="atmosphere flex-1">
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl gap-12 px-5 pb-20 pt-16 sm:px-8 md:grid-cols-12 md:pt-24 lg:pb-28">
          <div className="md:col-span-7">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
              Aventuras interativas · narrativa por turnos
            </p>
            <h1 className="mt-6 font-serif text-[2.6rem] leading-[1.05] tracking-tight text-balance sm:text-6xl lg:text-7xl">
              Toda escolha deixa rastro.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted text-pretty">
              Explore uma cidade sob névoa, uma estação à deriva e uma vila à beira da guerra. Converse,
              investigue, faça promessas — e descubra que o mundo lembra de cada uma delas.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <a href="#universos" className={buttonClasses("primary", "lg")}>
                Escolher um universo
              </a>
              <ContinueLink />
            </div>
            <p className="mt-6 font-mono text-xs text-faint">
              Modo demonstrativo · funciona sem IA, sem conta e sem conexão com servidores
            </p>
          </div>

          <figure
            className="self-end rounded-lg border border-line bg-surface/70 p-6 md:col-span-5"
            style={{ "--accent": nevoeiro.accent } as React.CSSProperties}
          >
            <figcaption className="font-mono text-[0.7rem] uppercase tracking-[0.16em] text-faint">
              <span className="text-accent">Trecho real</span> · {nevoeiro.title}
            </figcaption>
            <p className="mt-4 font-serif text-[1.05rem] leading-relaxed text-text/90">{preview}</p>
            <ol className="mt-5 space-y-2 border-t border-line pt-4 text-sm text-muted" aria-label="Exemplo de escolhas">
              {previewChoices.map((choice, index) => (
                <li key={choice.id} className="flex gap-3">
                  <span className="font-mono text-accent">{index + 1}</span>
                  <span>{choice.label}</span>
                </li>
              ))}
              <li className="flex gap-3 text-faint">
                <span className="font-mono">›</span>
                <span className="italic">ou escreva o que quiser fazer…</span>
              </li>
            </ol>
          </figure>
        </section>

        {/* Universos */}
        <section id="universos" aria-labelledby="universos-titulo" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-16 sm:px-8">
          <div className="flex items-end justify-between gap-6">
            <h2 id="universos-titulo" className="font-serif text-3xl sm:text-4xl">
              Universos
            </h2>
            <p className="hidden max-w-xs text-right text-sm text-muted sm:block">
              Três histórias originais, cada uma com capítulos, personagens e finais próprios.
            </p>
          </div>
          <ol className="mt-10 border-t border-line">
            {SCENARIOS.map((scenario, index) => (
              <li
                key={scenario.id}
                className="group relative border-b border-line"
                style={{ "--accent": scenario.accent } as React.CSSProperties}
              >
                <div className="grid gap-4 py-8 sm:grid-cols-12 sm:items-baseline sm:gap-6">
                  <span className="font-mono text-sm text-accent sm:col-span-1">{String(index + 1).padStart(2, "0")}</span>
                  <div className="sm:col-span-7">
                    <h3 className="font-serif text-2xl transition-colors duration-200 group-hover:text-accent sm:text-[1.9rem]">
                      <Link
                        href={`/aventuras/${scenario.id}`}
                        className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded focus-visible:after:outline-2 focus-visible:after:outline-accent"
                      >
                        {scenario.title}
                      </Link>
                    </h3>
                    <p className="mt-2 max-w-xl leading-relaxed text-muted">{scenario.tagline}</p>
                  </div>
                  <dl className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-faint sm:col-span-3 sm:flex-col">
                    <div>
                      <dt className="sr-only">Ambientação</dt>
                      <dd>{scenario.setting}</dd>
                    </div>
                    <div>
                      <dt className="sr-only">Estrutura</dt>
                      <dd>
                        {scenario.chapters.length} capítulos · {scenario.endings.length} finais
                      </dd>
                    </div>
                    <div>
                      <dt className="sr-only">Finais descobertos</dt>
                      <dd>
                        <EndingsProgress scenarioId={scenario.id} total={scenario.endings.length} />
                      </dd>
                    </div>
                  </dl>
                  <span
                    aria-hidden
                    className="hidden text-right text-xl text-faint transition-all duration-200 group-hover:translate-x-1 group-hover:text-accent sm:col-span-1 sm:block"
                  >
                    →
                  </span>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-faint">
            Cenário personalizado e editor de universos estão planejados para uma próxima versão.
          </p>
        </section>

        {/* Partidas */}
        <section id="partidas" aria-labelledby="partidas-titulo" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-16 sm:px-8">
          <h2 id="partidas-titulo" className="font-serif text-3xl sm:text-4xl">
            Partidas salvas
          </h2>
          <SavedGames />
        </section>

        {/* Como funciona */}
        <section
          id="como-funciona"
          aria-labelledby="como-titulo"
          className="mx-auto max-w-6xl scroll-mt-8 px-5 pb-24 pt-16 sm:px-8"
        >
          <h2 id="como-titulo" className="font-serif text-3xl sm:text-4xl">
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
