"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { Backdrop } from "@/components/atmosphere/backdrop";

interface HeroBackdropsProps {
  scenarios: { id: string }[];
}

/** Alterna as atmosferas dos universos em fusão lenta. Estático com movimento reduzido. */
export function HeroBackdrops({ scenarios }: HeroBackdropsProps) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduce) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % scenarios.length), 7000);
    return () => clearInterval(timer);
  }, [reduce, scenarios.length]);

  return (
    <>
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
    </>
  );
}
