import type { Metadata } from "next";
import { Suspense } from "react";
import { GameSkeleton } from "@/features/game/components/game-screen";
import { SummaryScreen } from "@/features/summary/summary-screen";

export const metadata: Metadata = {
  title: "Resumo da jornada",
  robots: { index: false },
};

export default function SummaryPage() {
  return (
    <Suspense fallback={<GameSkeleton />}>
      <SummaryScreen />
    </Suspense>
  );
}
