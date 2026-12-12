"use client";

import { useSyncExternalStore } from "react";
import { GameService } from "@/domain/service";
import { IndexedDbSaveRepository, isIndexedDbAvailable } from "@/lib/storage/indexeddb-repository";
import { MemorySaveRepository } from "@/lib/storage/memory-repository";
import { MockNarrativeProvider } from "@/narrative/mock/mock-provider";
import { scenarioRegistry } from "@/scenarios";

interface Runtime {
  service: GameService;
  /** false quando o navegador não oferece IndexedDB (saves só durante a sessão). */
  persistent: boolean;
}

let runtime: Runtime | null = null;

/**
 * Serviço de jogo no navegador. No MVP, o motor e o narrador demonstrativo
 * rodam localmente: não há chave de API nem servidor envolvidos.
 */
export function getRuntime(): Runtime {
  if (runtime) return runtime;
  const persistent = isIndexedDbAvailable();
  runtime = {
    persistent,
    service: new GameService({
      repository: persistent ? new IndexedDbSaveRepository() : new MemorySaveRepository(),
      // Pequena latência simulada para o estado de carregamento ser perceptível.
      provider: new MockNarrativeProvider(scenarioRegistry, { latencyMs: 280 }),
      scenarios: scenarioRegistry,
      timeoutMs: 10_000,
    }),
  };
  return runtime;
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const noopSubscribe = () => () => undefined;

/** Indica se os saves sobrevivem ao fechar a aba (false sem IndexedDB). */
export function useStoragePersistent(): boolean {
  return useSyncExternalStore(noopSubscribe, () => getRuntime().persistent, () => true);
}
