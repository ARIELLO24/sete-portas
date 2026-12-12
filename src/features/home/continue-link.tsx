"use client";

import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { useSaves } from "./saved-games";

/** Atalho para a partida em andamento mais recente, se existir. */
export function ContinueLink() {
  const { state } = useSaves();
  if (state.kind !== "ready") return null;
  const latest = state.saves.find((s) => !s.endingId);
  if (!latest) return null;
  return (
    <Link href={`/jogo/${latest.sessionId}`} className={buttonClasses("secondary", "lg")}>
      Continuar como {latest.playerName}
    </Link>
  );
}
