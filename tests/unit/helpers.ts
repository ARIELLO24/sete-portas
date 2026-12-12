import { buildNarrativeContext } from "@/domain/context";
import { applyTurn, createGame, type TurnAction } from "@/domain/engine";
import type { NarrativeProvider } from "@/domain/ports";
import type { ScenarioDefinition } from "@/domain/scenario";
import { NarrativeResponseSchema, type GameState } from "@/domain/schemas";
import { GameService } from "@/domain/service";
import { MemorySaveRepository } from "@/lib/storage/memory-repository";
import { MockNarrativeProvider, narrate } from "@/narrative/mock/mock-provider";
import { scenarioRegistry } from "@/scenarios";

export const NOW = "2026-12-12T12:00:00.000Z";

let counter = 0;
export function nextId(prefix = "acao") {
  counter += 1;
  return `${prefix}-${counter.toString().padStart(8, "0")}`;
}

export function makeService(provider: NarrativeProvider = new MockNarrativeProvider(scenarioRegistry), extra: Partial<ConstructorParameters<typeof GameService>[0]> = {}) {
  const repository = (extra.repository as MemorySaveRepository | undefined) ?? new MemorySaveRepository();
  const service = new GameService({
    provider,
    scenarios: scenarioRegistry,
    now: () => NOW,
    ...extra,
    repository,
  });
  return { service, repository };
}

/** Executa um turno de forma pura (sem serviço), usando o narrador demonstrativo. */
export function pureTurn(state: GameState, scenario: ScenarioDefinition, action: TurnAction): GameState {
  const context = buildNarrativeContext(state, scenario, action);
  const response = NarrativeResponseSchema.parse(narrate(scenario, context));
  return applyTurn(state, scenario, { action, actionId: nextId(), response, now: NOW }).state;
}

export function startPure(scenario: ScenarioDefinition, traitId = scenario.traits[0].id, name = "Ana"): GameState {
  const initial = createGame(scenario, { sessionId: nextId("sessao"), playerName: name, traitId, now: NOW });
  return pureTurn(initial, scenario, { type: "start" });
}

/** Segue uma lista de rótulos (ou IDs) de escolhas; falha se alguma não estiver disponível. */
export function playPath(state: GameState, scenario: ScenarioDefinition, choiceIds: string[]): GameState {
  let current = state;
  for (const id of choiceIds) {
    if (!current.pendingChoices.some((c) => c.id === id)) {
      throw new Error(
        `escolha ${id} indisponível no turno ${current.turn}; opções: ${current.pendingChoices.map((c) => c.id).join(", ")}`,
      );
    }
    current = pureTurn(current, scenario, { type: "choice", choiceId: id });
  }
  return current;
}
