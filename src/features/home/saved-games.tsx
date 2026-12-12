"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { SaveSummary } from "@/domain/ports";
import { formatRelative } from "@/features/game/labels";
import { getRuntime, useStoragePersistent } from "@/features/game/runtime";
import { getScenario } from "@/scenarios";

type LoadState = { kind: "loading" } | { kind: "error" } | { kind: "ready"; saves: SaveSummary[] };

export function useSaves() {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const refresh = useCallback(() => {
    getRuntime()
      .service.listGames()
      .then((saves) => setState({ kind: "ready", saves }))
      .catch(() => setState({ kind: "error" }));
  }, []);
  useEffect(refresh, [refresh]);
  return { state, refresh };
}

export function SavedGames() {
  const { state, refresh } = useSaves();
  const [toDelete, setToDelete] = useState<SaveSummary | null>(null);
  const persistent = useStoragePersistent();

  if (state.kind === "loading") {
    return (
      <p className="mt-8 text-muted" role="status">
        Carregando partidas…
      </p>
    );
  }
  if (state.kind === "error") {
    return (
      <p className="mt-8 text-danger" role="alert">
        Não foi possível ler as partidas salvas neste navegador.
      </p>
    );
  }

  return (
    <div className="mt-8">
      {!persistent && (
        <p className="mb-6 rounded-md border border-line bg-surface p-4 text-sm text-muted" role="note">
          Este navegador não permite armazenamento local. As partidas vão durar só enquanto a aba estiver aberta.
        </p>
      )}
      {state.saves.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line-strong px-6 py-10 text-center">
          <p className="font-serif text-xl">Nenhuma partida salva ainda.</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Suas aventuras são salvas automaticamente a cada turno, neste navegador. Escolha um universo acima para começar.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {state.saves.map((save) => {
            const scenario = getScenario(save.scenarioId);
            const ending = scenario?.endings.find((e) => e.id === save.endingId);
            const chapter = scenario?.chapters.find((c) => c.number === save.chapter);
            return (
              <li
                key={save.sessionId}
                className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"
                style={{ "--accent": scenario?.accent } as React.CSSProperties}
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-mono text-xs text-faint">
                    <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
                    {scenario?.title ?? "Cenário indisponível"}
                  </p>
                  <p className="mt-1 truncate text-lg">
                    {save.playerName}
                    <span className="text-muted">
                      {" "}
                      — {ending ? `concluída: ${ending.title}` : `Capítulo ${save.chapter}${chapter ? `, ${chapter.title}` : ""}`}
                    </span>
                  </p>
                  <p className="mt-1 text-sm text-faint">
                    Turno {save.turn} · salva {formatRelative(save.updatedAt)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Link
                    href={ending ? `/jogo/${save.sessionId}/resumo` : `/jogo/${save.sessionId}`}
                    className={buttonClasses("secondary", "sm")}
                  >
                    {ending ? "Ver resumo" : "Continuar"}
                    <span className="sr-only"> a partida de {save.playerName}</span>
                  </Link>
                  <button
                    type="button"
                    className={buttonClasses("ghost", "sm")}
                    onClick={() => setToDelete(save)}
                  >
                    Apagar<span className="sr-only"> a partida de {save.playerName}</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <ConfirmDialog
        open={toDelete !== null}
        title="Apagar esta partida?"
        description={`A aventura de ${toDelete?.playerName ?? ""} será removida deste navegador. Isso não pode ser desfeito.`}
        confirmLabel="Apagar partida"
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          if (toDelete) await getRuntime().service.deleteGame(toDelete.sessionId);
          setToDelete(null);
          refresh();
        }}
      />
    </div>
  );
}
