import type { Metadata } from "next";
import { Suspense } from "react";
import { GameScreen, GameSkeleton } from "@/features/game/components/game-screen";

export const metadata: Metadata = {
  title: "Aventura",
  robots: { index: false },
};

/**
 * A partida vive no navegador (IndexedDB), então a página é uma casca
 * estática e todo o conteúdo é carregado no cliente.
 */
export default function GamePage() {
  return (
    <Suspense fallback={<GameSkeleton />}>
      <GameScreen />
    </Suspense>
  );
}
