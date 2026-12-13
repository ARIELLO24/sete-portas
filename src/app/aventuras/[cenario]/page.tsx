import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Backdrop } from "@/components/atmosphere/backdrop";
import { Wordmark } from "@/components/layout/site-header";
import { ARTIFACT_LABEL, Artifact } from "@/components/three/artifact";
import { NewGameForm } from "@/features/new-game/new-game-form";
import { getScenario, SCENARIOS } from "@/scenarios";

export function generateStaticParams() {
  return SCENARIOS.map((s) => ({ cenario: s.id }));
}

export async function generateMetadata({ params }: PageProps<"/aventuras/[cenario]">): Promise<Metadata> {
  const { cenario } = await params;
  const scenario = getScenario(cenario);
  return { title: scenario ? scenario.title : "Universo não encontrado" };
}

export default async function NewAdventurePage({ params }: PageProps<"/aventuras/[cenario]">) {
  const { cenario } = await params;
  const scenario = getScenario(cenario);
  if (!scenario) notFound();

  return (
    <div className="relative isolate flex min-h-full flex-1 flex-col" style={{ "--accent": scenario.accent } as React.CSSProperties}>
      <div className="absolute inset-x-0 top-0 -z-10 h-[85vh] min-h-[36rem] overflow-hidden">
        <Backdrop scenarioId={scenario.id} className="opacity-70" priority />
        <div className="cine-fade-b absolute inset-0" />
        <div className="cine-fade-l absolute inset-0 hidden md:block" />
      </div>
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-5 sm:px-8">
        <Wordmark />
        <Link href="/#universos" className="text-sm text-muted transition-colors hover:text-text">
          ← Outros universos
        </Link>
      </header>
      <main id="conteudo" className="mx-auto grid w-full max-w-5xl flex-1 gap-12 px-5 pb-20 pt-10 sm:px-8 md:grid-cols-12 md:pt-16">
        <section className="md:col-span-6" aria-labelledby="titulo-cenario">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent">{scenario.setting}</p>
          <h1 id="titulo-cenario" className="mt-4 font-display text-5xl font-medium leading-[0.95] tracking-tight text-balance sm:text-7xl">
            {scenario.title}
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-text/80 text-pretty">{scenario.summary}</p>
          <Artifact
            scenarioId={scenario.id}
            accent={scenario.accent}
            label={ARTIFACT_LABEL[scenario.id] ?? scenario.title}
            className="mt-6 h-64 w-full sm:h-72"
          />
          <ol className="mt-4 space-y-3 border-t border-line pt-6" aria-label="Capítulos">
            {scenario.chapters.map((chapter) => (
              <li key={chapter.number} className="flex gap-4 text-sm">
                <span className="w-16 shrink-0 font-mono text-faint">Cap. {chapter.number}</span>
                <span className="text-muted">{chapter.title}</span>
              </li>
            ))}
          </ol>
          <p className="mt-8 text-sm text-faint">
            {scenario.endings.length} finais possíveis. Conteúdo sem violência gráfica; suspense por atmosfera e mistério.
          </p>
        </section>
        <section className="md:col-span-6" aria-labelledby="titulo-personagem">
          <div className="rounded-lg border border-line bg-surface/90 p-6 shadow-2xl shadow-black/50 backdrop-blur-sm sm:p-8">
            <h2 id="titulo-personagem" className="font-display text-3xl font-medium">
              Seu personagem
            </h2>
            <p className="mt-2 text-sm text-muted">O nome aparece na história. O ofício muda caminhos e relações.</p>
            <NewGameForm
              scenarioId={scenario.id}
              traits={scenario.traits.map(({ id, label, description }) => ({ id, label, description }))}
            />
          </div>
        </section>
      </main>
    </div>
  );
}
