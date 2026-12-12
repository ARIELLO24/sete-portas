import type { ScenarioDefinition, ScenarioRegistry } from "@/domain/scenario";
import { meridiana } from "./meridiana";
import { nevoeiro } from "./nevoeiro";
import { pedralva } from "./pedralva";

export const SCENARIOS: readonly ScenarioDefinition[] = [nevoeiro, meridiana, pedralva];

export const scenarioRegistry: ScenarioRegistry = new Map(SCENARIOS.map((s) => [s.id, s]));

export function getScenario(id: string): ScenarioDefinition | undefined {
  return scenarioRegistry.get(id);
}
