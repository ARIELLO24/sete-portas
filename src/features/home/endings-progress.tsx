"use client";

import { useDiscoveredEndings } from "@/features/game/endings-store";

export function EndingsProgress({ scenarioId, total }: { scenarioId: string; total: number }) {
  const discovered = useDiscoveredEndings()[scenarioId]?.length ?? 0;
  return (
    <span className={discovered > 0 ? "text-accent" : undefined}>
      {discovered}/{total} finais descobertos
    </span>
  );
}
