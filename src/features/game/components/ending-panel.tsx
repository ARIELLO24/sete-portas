"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ARTIFACT_LABEL, Artifact } from "@/components/three/artifact";
import { buttonClasses } from "@/components/ui/button";
import type { ScenarioDefinition } from "@/domain/scenario";
import type { GameState } from "@/domain/schemas";
import { ENDING_KIND_LABEL } from "../labels";

export function EndingPanel({ state, scenario }: { state: GameState; scenario: ScenarioDefinition }) {
  const reduceMotion = useReducedMotion();
  const ending = scenario.endings.find((e) => e.id === state.ending?.endingId);
  if (!ending) return null;
  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
      aria-labelledby="titulo-final"
      className="mt-14 border-t border-accent/60 pt-10"
    >
      <Artifact
        scenarioId={scenario.id}
        accent={scenario.accent}
        label={ARTIFACT_LABEL[scenario.id] ?? scenario.title}
        className="-mt-4 mb-6 h-56 w-full"
      />
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent">{ENDING_KIND_LABEL[ending.kind]}</p>
      <h2 id="titulo-final" className="mt-3 font-display text-5xl font-medium leading-none tracking-tight sm:text-6xl">
        {ending.title}
      </h2>
      <p className="mt-6 font-serif text-[1.15rem] italic leading-[1.75] text-text/90">{ending.epilogue}</p>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href={`/jogo/${state.sessionId}/resumo`} className={buttonClasses("primary", "lg")}>
          Ver resumo da jornada
        </Link>
        <Link href={`/aventuras/${scenario.id}`} className={buttonClasses("secondary", "lg")}>
          Jogar de novo
        </Link>
      </div>
    </motion.section>
  );
}
