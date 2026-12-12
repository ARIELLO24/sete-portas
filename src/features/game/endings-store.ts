"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";

const KEY = "storyforge:v1:finais";
const Schema = z.record(z.string().max(64), z.array(z.string().max(64)).max(20));
type Discovered = z.infer<typeof Schema>;

const EMPTY: Discovered = {};
let cache: Discovered | null = null;
const listeners = new Set<() => void>();

function read(): Discovered {
  if (cache) return cache;
  try {
    const parsed = Schema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? "{}"));
    cache = parsed.success ? parsed.data : {};
  } catch {
    cache = {};
  }
  return cache;
}

/** Registra um final descoberto (persistido por navegador, independente das partidas). */
export function recordEnding(scenarioId: string, endingId: string) {
  const current = read();
  const list = current[scenarioId] ?? [];
  if (list.includes(endingId)) return;
  cache = { ...current, [scenarioId]: [...list, endingId] };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // Armazenamento indisponível: mantém só em memória.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useDiscoveredEndings(): Discovered {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
