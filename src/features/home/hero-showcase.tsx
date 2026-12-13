"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { Backdrop } from "@/components/atmosphere/backdrop";
import { ARTIFACT_LABEL, Artifact } from "@/components/three/artifact";

interface HeroShowcaseProps {
  scenarios: { id: string; title: string; accent: string }[];
}

/**
 * Vitrine do hero: atmosfera ilustrada ao fundo e o artefato 3D do universo
 * em destaque. Alterna sozinha (exceto com movimento reduzido ou depois que
 * o visitante escolhe um universo).
 */
export function HeroShowcase({ scenarios }: HeroShowcaseProps) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    if (reduce || pinned) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % scenarios.length), 9000);
    return () => clearInterval(timer);
  }, [reduce, pinned, scenarios.length]);

  const current = scenarios[index];

  return (
    <>
      <div className="absolute inset-0 -z-20">
        {scenarios.map((s, i) => (
          <div
            key={s.id}
            aria-hidden
            className={`absolute inset-0 transition-opacity duration-[1800ms] ease-in-out ${
              i === index ? "opacity-100" : "opacity-0 [&_*]:[animation-play-state:paused]"
            }`}
          >
            <Backdrop scenarioId={s.id} />
          </div>
        ))}
      </div>

      <div
        className="absolute inset-x-0 top-14 z-0 h-[40svh] md:inset-y-0 md:left-auto md:right-0 md:top-0 md:h-full md:w-[58%] md:[mask-image:linear-gradient(to_right,transparent,black_22%)]"
        style={{ "--accent": current.accent } as React.CSSProperties}
      >
        <Artifact
          key="artifact"
          scenarioId={current.id}
          accent={current.accent}
          label={ARTIFACT_LABEL[current.id] ?? current.title}
          className="h-full w-full"
          showHint={false}
        />
      </div>

      <div className="absolute right-5 top-[calc(3.5rem+40svh-1.5rem)] z-20 flex items-center gap-3 sm:right-8 md:bottom-10 md:top-auto">
        <p className="hidden text-right font-mono text-[0.7rem] uppercase tracking-[0.2em] text-white/70 md:block" aria-live="polite">
          <span style={{ color: current.accent }}>{String(index + 1).padStart(2, "0")}</span> · {current.title}
          <span className="mt-1 block text-white/40">arraste o objeto para girar</span>
        </p>
        <div className="flex gap-1.5" role="group" aria-label="Mostrar universo">
          {scenarios.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setIndex(i);
                setPinned(true);
              }}
              aria-pressed={i === index}
              aria-label={`Mostrar ${s.title}`}
              className="flex h-6 w-6 items-center justify-center rounded-full"
            >
              <span
                className={`block rounded-full transition-all duration-300 ${i === index ? "h-2.5 w-2.5" : "h-1.5 w-1.5 opacity-50"}`}
                style={{ backgroundColor: s.accent }}
              />
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
