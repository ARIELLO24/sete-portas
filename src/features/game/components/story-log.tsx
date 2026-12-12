"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import type { TurnRecord } from "@/domain/schemas";

function Paragraphs({ text, className = "" }: { text: string; className?: string }) {
  // Texto do narrador é renderizado como texto puro (React escapa HTML).
  return (
    <div className={`prose-story ${className}`}>
      {text.split("\n\n").map((paragraph, index) => (
        <p key={index} className="whitespace-pre-line">
          {paragraph}
        </p>
      ))}
    </div>
  );
}

export function StoryLog({ history }: { history: TurnRecord[] }) {
  const reduceMotion = useReducedMotion();
  const latestRef = useRef<HTMLHeadingElement>(null);
  const previousLength = useRef(history.length);

  useEffect(() => {
    if (history.length > previousLength.current && latestRef.current) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      latestRef.current.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      latestRef.current.focus({ preventScroll: true });
    }
    previousLength.current = history.length;
  }, [history.length]);

  const earlier = history.slice(0, -1);
  const latest = history.at(-1);

  return (
    <div>
      {earlier.length > 0 && (
        <section aria-label="Turnos anteriores" className="space-y-8 pb-10">
          {earlier.map((turn) => (
            <article key={turn.id} className="border-l border-line pl-5">
              {turn.actionKind !== "start" && (
                <p className="font-mono text-xs text-faint">
                  <span aria-hidden>› </span>
                  <span className="sr-only">Sua ação: </span>
                  {turn.actionLabel}
                </p>
              )}
              <h3 className="mt-2 text-sm font-medium text-muted">{turn.sceneTitle}</h3>
              <Paragraphs text={turn.narrative} className="mt-2 font-serif text-[1.02rem] leading-relaxed text-muted/80" />
            </article>
          ))}
        </section>
      )}

      {latest && (
        <motion.article
          key={latest.id}
          initial={reduceMotion ? false : { opacity: 0, y: 14, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          aria-live="polite"
          className="scroll-mt-28"
        >
          {latest.actionKind !== "start" && (
            <p className="font-mono text-xs text-accent">
              <span aria-hidden>› </span>
              <span className="sr-only">Sua ação: </span>
              {latest.actionLabel}
            </p>
          )}
          <h2
            ref={latestRef}
            tabIndex={-1}
            className="mt-3 scroll-mt-28 font-display text-4xl font-medium leading-[1.05] tracking-tight text-balance focus:outline-none sm:text-[3.2rem]"
          >
            {latest.sceneTitle}
          </h2>
          <Paragraphs text={latest.narrative} className="mt-6 font-serif text-[1.15rem] leading-[1.75] text-text/95 sm:text-[1.2rem]" />
        </motion.article>
      )}
    </div>
  );
}
