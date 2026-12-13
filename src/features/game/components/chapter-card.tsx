"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect } from "react";
import { Backdrop } from "@/components/atmosphere/backdrop";

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

interface ChapterCardProps {
  scenarioId: string;
  scenarioTitle: string;
  chapter: number;
  title: string;
  onDone: () => void;
}

/** Cartela de capítulo, como num filme. Some sozinha, com clique ou com qualquer tecla. */
export function ChapterCard({ scenarioId, scenarioTitle, chapter, title, onDone }: ChapterCardProps) {
  const reduce = useReducedMotion();

  useEffect(() => {
    const timer = setTimeout(onDone, reduce ? 1600 : 2800);
    const onKey = () => onDone();
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [onDone, reduce]);

  return (
    <motion.div
      className="film-grain fixed inset-0 z-50 flex cursor-pointer items-center justify-center overflow-hidden bg-bg"
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reduce ? undefined : { opacity: 0 }}
      transition={{ duration: 0.7 }}
      onClick={onDone}
      role="status"
      aria-live="polite"
    >
      <Backdrop scenarioId={scenarioId} className="opacity-80" priority />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(10_10_11/0.7)_0%,rgb(10_10_11/0.35)_45%,rgb(10_10_11/0.85)_100%)]" />
      <motion.div
        className="relative px-6 text-center"
        initial={reduce ? false : { opacity: 0, y: 16, letterSpacing: "0.02em" }}
        animate={{ opacity: 1, y: 0, letterSpacing: "0em" }}
        transition={{ duration: 1.1, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
      >
        <p className="font-mono text-xs uppercase tracking-[0.35em] text-accent">
          Capítulo {ROMAN[chapter] ?? chapter}
        </p>
        <p className="mt-5 font-display text-5xl font-medium leading-none tracking-tight text-balance sm:text-7xl">{title}</p>
        <p className="mt-6 font-mono text-[0.7rem] uppercase tracking-[0.25em] text-faint">{scenarioTitle}</p>
      </motion.div>
    </motion.div>
  );
}
