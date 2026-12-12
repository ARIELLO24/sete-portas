import type { NarrativeContext } from "@/domain/context";
import { createGame, resolveCanonical, toCanonical } from "@/domain/engine";
import type { ScenarioDefinition } from "@/domain/scenario";
import type { CanonicalState, Choice } from "@/domain/schemas";
import { narrate } from "@/narrative/mock/mock-provider";
import { NOW } from "./helpers";

interface Node {
  canonical: CanonicalState;
  choices: Choice[];
}

function step(
  scenario: ScenarioDefinition,
  canonical: CanonicalState,
  playerAction: NarrativeContext["playerAction"],
) {
  const response = narrate(scenario, { canonical, playerAction } as NarrativeContext);
  const resolved = resolveCanonical(canonical, scenario, response, playerAction.kind === "start");
  return { canonical: resolved.state, choices: response.choices, endingId: resolved.endingId };
}

function key(scenario: ScenarioDefinition, node: Node): string {
  const c = node.canonical;
  return JSON.stringify([
    c.location,
    c.chapter,
    c.turn >= scenario.minTurnsForEnding,
    [...c.flags].sort(),
    [...c.discoveredClues].sort(),
    [...c.inventory].sort(),
    c.relationships,
    c.objectives,
    node.choices.map((x) => x.id),
  ]);
}

/**
 * Busca em largura sobre as escolhas sugeridas pelo narrador demonstrativo,
 * usando apenas o estado canônico. Devolve o caminho mais curto para cada final.
 */
export function exploreEndings(
  scenario: ScenarioDefinition,
  traitId: string,
  { maxStates = 200_000, stopAfter = Infinity }: { maxStates?: number; stopAfter?: number } = {},
) {
  const initial = createGame(scenario, { sessionId: "explorador-0001", playerName: "Teste", traitId, now: NOW });
  const opening = step(scenario, toCanonical(initial), { kind: "start" });
  const queue: { node: Node; path: string[] }[] = [{ node: opening, path: [] }];
  const seen = new Set([key(scenario, opening)]);
  const endings = new Map<string, string[]>();
  let explored = 0;

  for (let head = 0; head < queue.length && explored < maxStates; head++) {
    const { node, path } = queue[head];
    explored++;
    for (const choice of node.choices) {
      const next = step(scenario, node.canonical, { kind: "choice", choiceId: choice.id, label: choice.label });
      const nextPath = [...path, choice.id];
      if (next.endingId) {
        if (!endings.has(next.endingId)) endings.set(next.endingId, nextPath);
        continue;
      }
      const k = key(scenario, next);
      if (seen.has(k)) continue;
      seen.add(k);
      queue.push({ node: next, path: nextPath });
    }
    if (endings.size >= Math.min(stopAfter, scenario.endings.length)) break;
  }
  return { endings, explored };
}
