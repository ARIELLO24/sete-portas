"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Backdrop } from "@/components/atmosphere/backdrop";
import { Wordmark } from "@/components/layout/site-header";
import { buttonClasses, Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { ScenarioDefinition } from "@/domain/scenario";
import type { GameState } from "@/domain/schemas";
import { GameSkeleton } from "@/features/game/components/game-screen";
import { TrustMeter } from "@/features/game/components/side-panel";
import { useDiscoveredEndings } from "@/features/game/endings-store";
import { ENDING_KIND_LABEL } from "@/features/game/labels";
import { getRuntime } from "@/features/game/runtime";
import { useGame } from "@/features/game/use-game";
import { getScenario } from "@/scenarios";

function milestones(state: GameState, scenario: ScenarioDefinition) {
  const visible = scenario.objectives.filter((o) => state.objectives[o.id] !== "hidden");
  return [
    {
      label: "Investigação completa",
      detail: "Descobrir todas as pistas",
      done: state.discoveredClues.length === scenario.clues.length,
    },
    {
      label: "Laços fortes",
      detail: "Chegar à confiança 4 com alguém",
      done: Object.values(state.relationships).some((v) => v >= 4),
    },
    {
      label: "Ninguém ficou de fora",
      detail: "Conhecer todas as pessoas",
      done: scenario.characters.every((c) => state.characters[c.id]?.met),
    },
    {
      label: "Missão cumprida",
      detail: "Concluir todos os objetivos revelados",
      done: visible.length > 0 && visible.every((o) => state.objectives[o.id] === "done"),
    },
  ];
}

export function SummaryScreen() {
  const { sessao } = useParams<{ sessao: string }>();
  const router = useRouter();
  const game = useGame(sessao);
  const discovered = useDiscoveredEndings();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (game.status === "loading") return <GameSkeleton />;
  const state = game.state;
  const scenario = state ? getScenario(state.scenarioId) : undefined;
  if (!state || !scenario) {
    return (
      <main id="conteudo" className="mx-auto max-w-xl px-5 py-24 text-center">
        <h1 className="font-serif text-3xl">Resumo indisponível</h1>
        <p className="mt-3 text-muted">Esta partida não existe mais neste navegador.</p>
        <Link href="/" className={buttonClasses("primary", "md", "mt-8")}>
          Voltar ao início
        </Link>
      </main>
    );
  }

  const ending = scenario.endings.find((e) => e.id === state.ending?.endingId);
  const decisions = scenario.decisions.filter((d) => state.flags.includes(d.id));
  const met = scenario.characters.filter((c) => state.characters[c.id]?.met);
  const found = new Set(discovered[scenario.id] ?? []);
  if (ending) found.add(ending.id);

  return (
    <div className="relative isolate flex min-h-dvh flex-col" style={{ "--accent": scenario.accent } as React.CSSProperties}>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[80vh] overflow-hidden">
        <Backdrop scenarioId={scenario.id} className="opacity-60" priority />
        <div className="cine-fade-b absolute inset-0" />
      </div>
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-5 sm:px-8">
        <Wordmark />
        <Link href="/#partidas" className="text-sm text-muted transition-colors hover:text-text">
          Partidas salvas
        </Link>
      </header>
      <main id="conteudo" className="mx-auto w-full max-w-5xl flex-1 px-5 pb-24 pt-8 sm:px-8">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent">
          Resumo da jornada · {scenario.title}
        </p>
        {ending ? (
          <>
            <h1 className="mt-4 font-display text-5xl font-medium leading-[0.95] tracking-tight text-balance sm:text-8xl">{ending.title}</h1>
            <p className="mt-2 font-mono text-sm text-muted">
              {ENDING_KIND_LABEL[ending.kind]} · {state.player.name}
            </p>
            <p className="mt-8 max-w-3xl font-serif text-xl italic leading-relaxed text-text/90">{ending.epilogue}</p>
          </>
        ) : (
          <>
            <h1 className="mt-4 font-serif text-4xl">A aventura ainda não terminou.</h1>
            <Link href={`/jogo/${state.sessionId}`} className={buttonClasses("primary", "md", "mt-6")}>
              Continuar a partida
            </Link>
          </>
        )}

        <dl className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
          {[
            ["Turnos", String(state.turn)],
            ["Pistas", `${state.discoveredClues.length} de ${scenario.clues.length}`],
            ["Decisões marcantes", String(decisions.length)],
            ["Pessoas conhecidas", `${met.length} de ${scenario.characters.length}`],
          ].map(([label, value]) => (
            <div key={label} className="bg-surface px-5 py-5">
              <dt className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-faint">{label}</dt>
              <dd className="mt-2 font-serif text-3xl">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-16 grid gap-14 md:grid-cols-2">
          <section aria-labelledby="titulo-decisoes">
            <h2 id="titulo-decisoes" className="font-display text-3xl font-medium">
              Decisões que marcaram a história
            </h2>
            {decisions.length === 0 ? (
              <p className="mt-4 text-sm text-faint">Nenhuma decisão irreversível nesta jornada.</p>
            ) : (
              <ol className="mt-4 space-y-3">
                {decisions.map((d) => (
                  <li key={d.id} className="flex gap-3 border-l-2 border-accent pl-4 text-muted">
                    {d.label}
                  </li>
                ))}
              </ol>
            )}

            <h2 className="mt-12 font-display text-3xl font-medium">Marcos desta jornada</h2>
            <ul className="mt-4 space-y-3">
              {milestones(state, scenario).map((m) => (
                <li key={m.label} className="flex gap-3">
                  <span aria-hidden className={`mt-0.5 w-4 font-mono ${m.done ? "text-accent" : "text-faint"}`}>
                    {m.done ? "✓" : "·"}
                  </span>
                  <span>
                    <span className={m.done ? "text-text" : "text-faint"}>{m.label}</span>
                    <span className="sr-only">{m.done ? " (alcançado)" : " (não alcançado)"}</span>
                    <span className="block text-xs text-faint">{m.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="titulo-pessoas">
            <h2 id="titulo-pessoas" className="font-display text-3xl font-medium">
              Pessoas
            </h2>
            {met.length === 0 ? (
              <p className="mt-4 text-sm text-faint">Você não conheceu ninguém nesta jornada.</p>
            ) : (
              <ul className="mt-4 space-y-5">
                {met.map((c) => (
                  <li key={c.id}>
                    <p>
                      {c.name} <span className="text-sm text-faint">· {c.role}</span>
                    </p>
                    <TrustMeter value={state.relationships[c.id] ?? 0} />
                  </li>
                ))}
              </ul>
            )}

            <h2 className="mt-12 font-display text-3xl font-medium">Finais deste universo</h2>
            <p className="mt-1 text-sm text-faint">
              {found.size} de {scenario.endings.length} descobertos neste navegador
            </p>
            <ul className="mt-4 space-y-2">
              {scenario.endings.map((e) => (
                <li key={e.id} className="flex items-baseline justify-between gap-4 border-b border-line pb-2 text-sm">
                  {found.has(e.id) ? (
                    <>
                      <span className={e.id === ending?.id ? "text-accent" : "text-text"}>{e.title}</span>
                      <span className="font-mono text-xs text-faint">{ENDING_KIND_LABEL[e.kind]}</span>
                    </>
                  ) : (
                    <span className="text-faint">Final ainda não descoberto</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <details className="group mt-16 rounded-lg border border-line bg-surface/60">
          <summary className="cursor-pointer list-none px-5 py-4 font-medium marker:content-none">
            <span className="mr-2 inline-block text-accent transition-transform group-open:rotate-90" aria-hidden>
              ›
            </span>
            Reler a história completa ({state.history.length} trechos)
          </summary>
          <ol className="space-y-8 border-t border-line px-5 py-6">
            {state.history.map((turn) => (
              <li key={turn.id}>
                {turn.actionKind !== "start" && <p className="font-mono text-xs text-faint">› {turn.actionLabel}</p>}
                <h3 className="mt-1 font-medium">{turn.sceneTitle}</h3>
                <p className="mt-2 whitespace-pre-line font-serif leading-relaxed text-muted">{turn.narrative}</p>
              </li>
            ))}
          </ol>
        </details>

        <div className="mt-12 flex flex-wrap gap-3">
          <Link href={`/aventuras/${scenario.id}`} className={buttonClasses("primary", "lg")}>
            Jogar de novo
          </Link>
          <Link href="/#universos" className={buttonClasses("secondary", "lg")}>
            Outros universos
          </Link>
          <Button variant="ghost" size="lg" onClick={() => setConfirmDelete(true)}>
            Apagar partida
          </Button>
        </div>
      </main>
      <ConfirmDialog
        open={confirmDelete}
        title="Apagar esta partida?"
        description="O resumo e o histórico desta aventura serão removidos deste navegador. Os finais descobertos continuam registrados."
        confirmLabel="Apagar partida"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await getRuntime().service.deleteGame(state.sessionId);
          router.push("/");
        }}
      />
    </div>
  );
}
