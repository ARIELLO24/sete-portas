import { evaluate } from "./conditions";
import {
  allowedFlags,
  lastChapter,
  type ScenarioDefinition,
} from "./scenario";
import {
  LIMITS,
  SCHEMA_VERSION,
  type CanonicalState,
  type GameState,
  type JournalEntry,
  type NarrativeResponse,
  type PlayerAction,
  type ProposedEvent,
  type TurnRecord,
} from "./schemas";
import { cleanText, truncate } from "./text";

/* ------------------------------------------------------------------ */
/* Criação de partida                                                   */
/* ------------------------------------------------------------------ */

export interface NewGameInput {
  sessionId: string;
  playerName: string;
  traitId: string;
  now: string;
}

export function createGame(scenario: ScenarioDefinition, input: NewGameInput): GameState {
  const trait = scenario.traits.find((t) => t.id === input.traitId);
  if (!trait) throw new EngineError("invalid_trait", "Ofício inexistente para este cenário.");

  const inventory = unique([...scenario.start.items, ...(trait.startItems ?? [])]);
  const relationships: Record<string, number> = {};
  const characters: Record<string, { met: boolean }> = {};
  for (const character of scenario.characters) {
    relationships[character.id] = clampTrust(
      character.initialTrust + (trait.startTrust?.[character.id] ?? 0),
    );
    characters[character.id] = { met: false };
  }
  const objectives: GameState["objectives"] = {};
  for (const objective of scenario.objectives) objectives[objective.id] = objective.initial;

  return {
    schemaVersion: SCHEMA_VERSION,
    sessionId: input.sessionId,
    scenarioId: scenario.id,
    revision: 0,
    turn: 0,
    chapter: 1,
    location: scenario.start.location,
    player: { name: cleanText(input.playerName), traitId: trait.id },
    inventory,
    obtainedItems: [...inventory],
    characters,
    relationships,
    discoveredClues: [],
    flags: [],
    objectives,
    pendingChoices: [],
    actionHints: [],
    journal: [],
    history: [],
    memory: { summary: "", facts: [] },
    ending: null,
    processedActions: [],
    createdAt: input.now,
    updatedAt: input.now,
  };
}

export class EngineError extends Error {
  constructor(
    public readonly code:
      | "invalid_trait"
      | "invalid_action"
      | "concluded"
      | "unknown_scenario"
      | "invalid_response",
    message: string,
  ) {
    super(message);
    this.name = "EngineError";
  }
}

/* ------------------------------------------------------------------ */
/* Ações                                                               */
/* ------------------------------------------------------------------ */

export type TurnAction = PlayerAction | { type: "start" };

/** Valida a ação contra o estado confirmado. Lança EngineError se inválida. */
export function assertActionAllowed(state: GameState, action: TurnAction): void {
  if (state.ending) throw new EngineError("concluded", "Esta aventura já foi concluída.");
  if (action.type === "start") {
    if (state.revision !== 0 || state.history.length > 0) {
      throw new EngineError("invalid_action", "A aventura já começou.");
    }
    return;
  }
  if (state.revision === 0) {
    throw new EngineError("invalid_action", "A aventura ainda não começou.");
  }
  if (action.type === "choice" && !state.pendingChoices.some((c) => c.id === action.choiceId)) {
    throw new EngineError("invalid_action", "Essa opção não está disponível agora.");
  }
}

export function describeAction(state: GameState, action: TurnAction): string {
  if (action.type === "start") return "Início";
  if (action.type === "choice") {
    return state.pendingChoices.find((c) => c.id === action.choiceId)?.label ?? action.choiceId;
  }
  return cleanText(action.text);
}

/* ------------------------------------------------------------------ */
/* Eventos                                                             */
/* ------------------------------------------------------------------ */

export interface RejectedEvent {
  event: ProposedEvent;
  reason: string;
}

export interface EventResult {
  ok: boolean;
  reason?: string;
}

/** Verifica um evento contra o estado atual (sem alterar nada). */
export function validateEvent(
  state: CanonicalState,
  scenario: ScenarioDefinition,
  event: ProposedEvent,
): EventResult {
  switch (event.type) {
    case "discover_clue": {
      const clue = scenario.clues.find((c) => c.id === event.clueId);
      if (!clue) return fail("pista inexistente");
      if (state.discoveredClues.includes(clue.id)) return fail("pista já descoberta");
      const missing = (clue.requires ?? []).filter((r) => !state.discoveredClues.includes(r));
      if (missing.length) return fail(`pré-requisito ausente: ${missing.join(", ")}`);
      return ok();
    }
    case "add_item": {
      if (!scenario.items.some((i) => i.id === event.itemId)) return fail("objeto inexistente");
      if (state.inventory.includes(event.itemId)) return fail("objeto duplicado");
      if (state.obtainedItems.includes(event.itemId)) return fail("objeto já obtido antes");
      return ok();
    }
    case "remove_item":
      if (!state.inventory.includes(event.itemId)) return fail("objeto não está no inventário");
      return ok();
    case "meet_character": {
      if (!scenario.characters.some((c) => c.id === event.characterId)) {
        return fail("personagem inexistente");
      }
      if (state.characters[event.characterId]?.met) return fail("personagem já conhecido");
      return ok();
    }
    case "update_relationship": {
      if (!scenario.characters.some((c) => c.id === event.characterId)) {
        return fail("personagem inexistente");
      }
      if (!state.characters[event.characterId]?.met) return fail("personagem ainda não conhecido");
      return ok();
    }
    case "advance_objective": {
      if (!scenario.objectives.some((o) => o.id === event.objectiveId)) {
        return fail("objetivo inexistente");
      }
      const current = state.objectives[event.objectiveId];
      if (current === "done" || current === "failed") return fail("objetivo já encerrado");
      if (current === event.status) return fail("objetivo já neste estado");
      return ok();
    }
    case "change_location": {
      const location = scenario.locations.find((l) => l.id === event.locationId);
      if (!location) return fail("local inexistente");
      if (state.location === location.id) return fail("já está neste local");
      if (!evaluate(location.requires, state)) return fail("acesso bloqueado");
      return ok();
    }
    case "set_flag":
      if (!allowedFlags(scenario).has(event.flagId)) return fail("marcador não declarado");
      if (state.flags.includes(event.flagId)) return fail("marcador já definido");
      return ok();
  }
}

/** Aplica um evento já validado (muta `state`). Retorna uma entrada de diário opcional. */
function applyValidEvent(
  state: CanonicalState,
  scenario: ScenarioDefinition,
  event: ProposedEvent,
): Omit<JournalEntry, "id" | "turn"> | null {
  switch (event.type) {
    case "discover_clue": {
      state.discoveredClues.push(event.clueId);
      const clue = scenario.clues.find((c) => c.id === event.clueId)!;
      return { kind: "clue", text: `${clue.title}: ${clue.description}` };
    }
    case "add_item": {
      state.inventory.push(event.itemId);
      state.obtainedItems.push(event.itemId);
      const item = scenario.items.find((i) => i.id === event.itemId)!;
      return { kind: "item", text: `Obteve: ${item.name}.` };
    }
    case "remove_item": {
      state.inventory = state.inventory.filter((i) => i !== event.itemId);
      const item = scenario.items.find((i) => i.id === event.itemId);
      return { kind: "item", text: `Deixou de ter: ${item?.name ?? event.itemId}.` };
    }
    case "meet_character": {
      state.characters[event.characterId] = { met: true };
      const character = scenario.characters.find((c) => c.id === event.characterId)!;
      return { kind: "relationship", text: `Conheceu ${character.name}, ${character.role}.` };
    }
    case "update_relationship": {
      const before = state.relationships[event.characterId] ?? 0;
      const after = clampTrust(before + event.delta);
      state.relationships[event.characterId] = after;
      if (after === before) return null;
      const character = scenario.characters.find((c) => c.id === event.characterId)!;
      const verb = after > before ? "confia mais em você" : "confia menos em você";
      const reason = event.reason ? ` (${cleanText(event.reason)})` : "";
      return { kind: "relationship", text: `${character.name} ${verb}${reason}.` };
    }
    case "advance_objective": {
      state.objectives[event.objectiveId] = event.status;
      const objective = scenario.objectives.find((o) => o.id === event.objectiveId)!;
      const label =
        event.status === "done"
          ? "Objetivo concluído"
          : event.status === "failed"
            ? "Objetivo perdido"
            : "Novo objetivo";
      return { kind: "objective", text: `${label}: ${objective.title}.` };
    }
    case "change_location": {
      state.location = event.locationId;
      const location = scenario.locations.find((l) => l.id === event.locationId)!;
      return { kind: "location", text: `Chegou a: ${location.name}.` };
    }
    case "set_flag": {
      state.flags.push(event.flagId);
      const decision = scenario.decisions.find((d) => d.id === event.flagId);
      return decision ? { kind: "decision", text: `Decisão: ${decision.label}.` } : null;
    }
  }
}

/**
 * Aplica uma lista de eventos em ordem. Cada evento é validado contra o
 * estado resultante dos anteriores. Não muta o estado de entrada.
 */
export function applyEvents<T extends CanonicalState>(
  state: T,
  scenario: ScenarioDefinition,
  events: readonly ProposedEvent[],
): { state: T; applied: ProposedEvent[]; rejected: RejectedEvent[]; journal: Omit<JournalEntry, "id" | "turn">[] } {
  const draft = structuredClone(state);
  const applied: ProposedEvent[] = [];
  const rejected: RejectedEvent[] = [];
  const journal: Omit<JournalEntry, "id" | "turn">[] = [];
  for (const event of events.slice(0, LIMITS.maxEvents)) {
    const result = validateEvent(draft, scenario, event);
    if (!result.ok) {
      rejected.push({ event, reason: result.reason ?? "inválido" });
      continue;
    }
    const entry = applyValidEvent(draft, scenario, event);
    applied.push(event);
    if (entry) journal.push(entry);
  }
  return { state: draft, applied, rejected, journal };
}

/* ------------------------------------------------------------------ */
/* Finais                                                              */
/* ------------------------------------------------------------------ */

export function validateEnding(
  state: CanonicalState,
  scenario: ScenarioDefinition,
  endingId: string,
): EventResult {
  const ending = scenario.endings.find((e) => e.id === endingId);
  if (!ending) return fail("final inexistente");
  if (state.turn < scenario.minTurnsForEnding) return fail("conclusão prematura");
  if (state.chapter < (ending.minChapter ?? lastChapter(scenario))) {
    return fail("capítulo insuficiente para concluir");
  }
  if (!evaluate(ending.requires, state)) return fail("condições do final não atendidas");
  return ok();
}

/** Final elegível de maior prioridade, se houver. */
export function bestEligibleEnding(state: CanonicalState, scenario: ScenarioDefinition) {
  return [...scenario.endings]
    .sort((a, b) => b.priority - a.priority)
    .find((e) => validateEnding(state, scenario, e.id).ok);
}

/* ------------------------------------------------------------------ */
/* Transição canônica (núcleo das regras do turno)                     */
/* ------------------------------------------------------------------ */

/**
 * Aplica a parte de regras de um turno sobre o estado canônico: avanço de
 * turno, eventos, capítulo e final. Não toca em histórico, diário ou
 * memória. Usada por `applyTurn` e por ferramentas de verificação.
 */
export function resolveCanonical(
  canonical: CanonicalState,
  scenario: ScenarioDefinition,
  response: Pick<NarrativeResponse, "proposedEvents" | "chapterHint" | "endingProposal">,
  isStart: boolean,
) {
  const base = structuredClone(canonical);
  if (!isStart) base.turn += 1;
  const events = applyEvents(base, scenario, response.proposedEvents);
  const next = events.state;

  // Capítulo: só avança um por vez e nunca além do último.
  if (response.chapterHint && response.chapterHint === next.chapter + 1) {
    next.chapter = Math.min(response.chapterHint, lastChapter(scenario));
  }

  // Final: o motor confere condições antes de aceitar.
  let endingId: string | undefined;
  let endingRejected: string | undefined;
  if (response.endingProposal) {
    const verdict = validateEnding(next, scenario, response.endingProposal.endingId);
    if (verdict.ok) endingId = response.endingProposal.endingId;
    else endingRejected = verdict.reason;
  }
  return { ...events, state: next, endingId, endingRejected };
}

/* ------------------------------------------------------------------ */
/* Turno completo                                                      */
/* ------------------------------------------------------------------ */

export interface TurnResult {
  state: GameState;
  applied: ProposedEvent[];
  rejected: RejectedEvent[];
  endingRejected?: string;
}

export interface ApplyTurnInput {
  action: TurnAction;
  actionId: string;
  response: NarrativeResponse;
  now: string;
}

/**
 * Função pura do turno: recebe o estado confirmado, a ação e a resposta já
 * validada pelo schema, e devolve o novo estado. O narrador propõe; o
 * motor decide.
 */
export function applyTurn(
  state: GameState,
  scenario: ScenarioDefinition,
  input: ApplyTurnInput,
): TurnResult {
  if (state.scenarioId !== scenario.id) {
    throw new EngineError("unknown_scenario", "Cenário não corresponde à partida.");
  }
  assertActionAllowed(state, input.action);
  const { response, action } = input;
  const actionLabel = describeAction(state, action);

  const resolved = resolveCanonical(toCanonical(state), scenario, response, action.type === "start");
  const next: GameState = { ...structuredClone(state), ...resolved.state };
  const events = resolved;
  const endingRejected = resolved.endingRejected;
  if (resolved.endingId) next.ending = { endingId: resolved.endingId, turn: next.turn };

  next.pendingChoices = next.ending
    ? []
    : response.choices.map((c) => ({ id: c.id, label: cleanText(c.label) }));
  next.actionHints = next.ending
    ? []
    : [...new Set((response.actionHints ?? []).map((h) => cleanText(h)).filter(Boolean))].slice(0, LIMITS.maxActionHints);

  // Diário
  const journal: JournalEntry[] = events.journal.map((entry, index) => ({
    ...entry,
    id: `${input.actionId}:${index}`,
    turn: next.turn,
  }));
  next.journal = [...next.journal, ...journal].slice(-LIMITS.journalKept);

  // Memória: fatos deduplicados, limitados em tamanho e quantidade.
  const facts = [...next.memory.facts];
  for (const raw of response.memoryFacts) {
    const fact = truncate(cleanText(raw), LIMITS.memoryFact);
    if (fact && !facts.includes(fact)) facts.push(fact);
  }
  next.memory.facts = facts.slice(-LIMITS.factsKept);

  const record: TurnRecord = {
    id: input.actionId,
    turn: next.turn,
    chapter: next.chapter,
    actionKind: action.type,
    actionLabel: truncate(actionLabel, LIMITS.freeTextMax + 20),
    sceneTitle: truncate(cleanText(response.sceneTitle), LIMITS.sceneTitle),
    narrative: truncate(cleanText(response.narrative), LIMITS.narrative),
  };
  next.history = [...next.history, record].slice(-LIMITS.historyKept);

  next.revision = state.revision + 1;
  next.processedActions = [
    ...next.processedActions,
    { actionId: input.actionId, revision: next.revision },
  ].slice(-LIMITS.processedActionsKept);
  next.updatedAt = input.now;
  next.memory.summary = buildSummary(next, scenario);

  return { state: next, applied: events.applied, rejected: events.rejected, endingRejected };
}

/* ------------------------------------------------------------------ */
/* Resumo cumulativo (derivado do estado estruturado)                  */
/* ------------------------------------------------------------------ */

export function buildSummary(state: GameState, scenario: ScenarioDefinition): string {
  const location = scenario.locations.find((l) => l.id === state.location)?.name ?? state.location;
  const chapter = scenario.chapters.find((c) => c.number === state.chapter)?.title ?? "";
  const clues = state.discoveredClues
    .map((id) => scenario.clues.find((c) => c.id === id)?.title)
    .filter(Boolean);
  const decisions = scenario.decisions.filter((d) => state.flags.includes(d.id)).map((d) => d.label);
  const relations = scenario.characters
    .filter((c) => state.characters[c.id]?.met)
    .map((c) => `${c.name} (confiança ${state.relationships[c.id] ?? 0})`);
  const items = state.inventory
    .map((id) => scenario.items.find((i) => i.id === id)?.name)
    .filter(Boolean);

  const parts = [
    `Capítulo ${state.chapter}${chapter ? ` — ${chapter}` : ""}. Turno ${state.turn}. Local: ${location}.`,
    clues.length ? `Pistas: ${clues.join("; ")}.` : "Nenhuma pista descoberta ainda.",
    decisions.length ? `Decisões irreversíveis: ${decisions.join("; ")}.` : "",
    relations.length ? `Relações: ${relations.join("; ")}.` : "",
    items.length ? `Inventário: ${items.join(", ")}.` : "Inventário vazio.",
  ];
  return truncate(parts.filter(Boolean).join(" "), 4000);
}

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

export function toCanonical(state: GameState): CanonicalState {
  return {
    scenarioId: state.scenarioId,
    turn: state.turn,
    chapter: state.chapter,
    location: state.location,
    player: state.player,
    inventory: state.inventory,
    obtainedItems: state.obtainedItems,
    characters: state.characters,
    relationships: state.relationships,
    discoveredClues: state.discoveredClues,
    flags: state.flags,
    objectives: state.objectives,
  };
}

function clampTrust(value: number): number {
  return Math.max(LIMITS.relationshipMin, Math.min(LIMITS.relationshipMax, value));
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

function ok(): EventResult {
  return { ok: true };
}

function fail(reason: string): EventResult {
  return { ok: false, reason };
}
