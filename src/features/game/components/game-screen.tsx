"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { AnimatePresence } from "motion/react";
import { useCallback, useState } from "react";
import { Backdrop } from "@/components/atmosphere/backdrop";
import { Wordmark } from "@/components/layout/site-header";
import { buttonClasses } from "@/components/ui/button";
import { getScenario } from "@/scenarios";
import { useStoragePersistent } from "../runtime";
import { useGame } from "../use-game";
import { ChapterCard } from "./chapter-card";
import { EndingPanel } from "./ending-panel";
import { PANEL_TABS, SidePanel, type PanelTab } from "./side-panel";
import { StoryLog } from "./story-log";
import { TurnControls } from "./turn-controls";

type MobileTab = "historia" | PanelTab;

const timeFormat = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });

export function GameScreen() {
  const { sessao } = useParams<{ sessao: string }>();
  const game = useGame(sessao);
  const [mobileTab, setMobileTab] = useState<MobileTab>("historia");
  const [panelTab, setPanelTab] = useState<PanelTab>("diario");
  const [panelOpen, setPanelOpen] = useState(true);
  const persistent = useStoragePersistent();
  // Último capítulo cuja cartela já foi exibida. Partida nova: mostra o capítulo 1.
  const [seenChapter, setSeenChapter] = useState<number | null>(null);
  if (game.state && seenChapter === null) {
    setSeenChapter(game.state.turn === 0 ? 0 : game.state.chapter);
  }
  const currentChapter = game.state?.chapter ?? 0;
  const dismissCard = useCallback(() => setSeenChapter(currentChapter), [currentChapter]);

  if (game.status === "loading") return <GameSkeleton />;

  const state = game.state;
  const scenario = state ? getScenario(state.scenarioId) : undefined;
  if (game.status === "missing" || !state || !scenario) return <MissingGame />;

  const chapter = scenario.chapters.find((c) => c.number === state.chapter);
  const thinking = game.status === "thinking";
  const showCard = seenChapter !== null && state.chapter > seenChapter && !state.ending;

  return (
    <div className="relative isolate flex min-h-dvh flex-col" style={{ "--accent": scenario.accent } as React.CSSProperties}>
      <div
        aria-hidden
        className={`pointer-events-none fixed inset-x-0 top-0 -z-10 h-[75vh] transition-opacity duration-1000 ${state.ending ? "opacity-70" : "opacity-40"}`}
      >
        <Backdrop scenarioId={scenario.id} priority />
        <div className="cine-fade-b absolute inset-0" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,transparent,rgb(10_10_11/0.6))]" />
      </div>
      <AnimatePresence>
        {showCard && (
          <ChapterCard
            key={state.chapter}
            scenarioId={scenario.id}
            scenarioTitle={scenario.title}
            chapter={state.chapter}
            title={chapter?.title ?? ""}
            onDone={dismissCard}
          />
        )}
      </AnimatePresence>
      <header className="sticky top-0 z-20 border-b border-line/80 bg-bg/90 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Wordmark className="shrink-0" />
          <div className="min-w-0 flex-1 border-l border-line pl-4">
            <p className="truncate text-sm">{scenario.title}</p>
            <p className="truncate font-mono text-[0.7rem] text-faint">
              Capítulo {state.chapter}
              {chapter ? ` · ${chapter.title}` : ""}
              <span className="hidden sm:inline"> · Turno {state.turn}</span>
            </p>
          </div>
          <span
            className="hidden rounded border border-line-strong px-2 py-0.5 font-mono text-[0.65rem] uppercase tracking-wider text-muted sm:inline"
            title="Narrador demonstrativo: textos escritos à mão combinados por regras, sem IA."
          >
            Modo demo
          </span>
          <p className="hidden text-xs text-faint md:block" aria-live="polite">
            {thinking
              ? "Salvando…"
              : persistent
                ? `Salvo às ${timeFormat.format(new Date(game.savedAt ?? state.updatedAt))}`
                : "Sem armazenamento local"}
          </p>
          <button
            type="button"
            onClick={() => setPanelOpen((open) => !open)}
            aria-expanded={panelOpen}
            aria-controls="painel-aventura"
            className="hidden rounded px-2 py-1 text-sm text-muted transition-colors hover:text-text lg:block"
          >
            {panelOpen ? "Ocultar painel" : "Mostrar painel"}
          </button>
        </div>
      </header>

      <div
        className={`mx-auto w-full max-w-7xl flex-1 px-5 pb-28 pt-10 sm:px-8 lg:grid lg:gap-12 lg:pb-16 ${
          panelOpen ? "lg:grid-cols-[minmax(0,1fr)_20rem]" : "lg:grid-cols-1"
        }`}
      >
        <main id="conteudo" className={`mx-auto w-full max-w-[42rem] ${mobileTab === "historia" ? "" : "hidden lg:block"}`}>
          <StoryLog history={state.history} />
          {state.ending ? (
            <EndingPanel state={state} scenario={scenario} />
          ) : (
            <TurnControls
              choices={state.pendingChoices}
              hints={state.actionHints}
              thinking={thinking}
              error={game.error}
              onPlay={game.play}
              onRetry={game.retry}
              onDismissError={game.dismissError}
            />
          )}
        </main>

        {/* Desktop: painel lateral recolhível */}
        <aside
          id="painel-aventura"
          aria-label="Painel da aventura"
          className={`${panelOpen ? "lg:block" : ""} hidden lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto lg:pr-1`}
        >
          <SidePanel state={state} scenario={scenario} tab={panelTab} onTabChange={setPanelTab} showTabs />
        </aside>

        {/* Celular: painel como aba */}
        {mobileTab !== "historia" && (
          <section className="mx-auto max-w-[42rem] lg:hidden" aria-label="Painel da aventura">
            <h2 className="font-serif text-2xl">{PANEL_TABS.find((t) => t.id === mobileTab)?.label}</h2>
            <SidePanel state={state} scenario={scenario} tab={mobileTab} onTabChange={setMobileTab} showTabs={false} />
          </section>
        )}
      </div>

      <nav
        aria-label="Seções da aventura"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {[{ id: "historia" as const, label: "História" }, ...PANEL_TABS].map((tab) => (
            <li key={tab.id}>
              <button
                type="button"
                onClick={() => {
                  setMobileTab(tab.id);
                  window.scrollTo({ top: 0 });
                }}
                aria-current={mobileTab === tab.id ? "page" : undefined}
                className={`flex h-14 w-full flex-col items-center justify-center gap-1 text-xs transition-colors ${
                  mobileTab === tab.id ? "text-text" : "text-faint"
                }`}
              >
                <span aria-hidden className={`h-0.5 w-5 rounded-full ${mobileTab === tab.id ? "bg-accent" : "bg-transparent"}`} />
                {tab.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

export function GameSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[42rem] px-5 pt-24" role="status" aria-label="Carregando a aventura">
      <div className="h-3 w-32 animate-pulse rounded bg-surface-2" />
      <div className="mt-6 h-9 w-3/4 animate-pulse rounded bg-surface-2" />
      <div className="mt-8 space-y-3">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-4 animate-pulse rounded bg-surface" style={{ width: `${92 - i * 6}%` }} />
        ))}
      </div>
    </div>
  );
}

function MissingGame() {
  return (
    <main id="conteudo" className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-5 py-24 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-faint">Partida não encontrada</p>
      <h1 className="mt-4 font-serif text-4xl">Esta história se perdeu na névoa.</h1>
      <p className="mt-4 text-muted">
        A partida pode ter sido apagada, ou foi salva em outro navegador. As partidas ficam guardadas apenas no navegador em
        que foram criadas.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/" className={buttonClasses("primary")}>
          Voltar ao início
        </Link>
        <Link href="/#universos" className={buttonClasses("secondary")}>
          Nova aventura
        </Link>
      </div>
    </main>
  );
}
