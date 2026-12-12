import type { ObjectiveStatus, ProposedEvent } from "./schemas";

/**
 * Condições declarativas (dados, não funções): podem ser serializadas,
 * validadas e, no futuro, editadas por um editor de cenários.
 */
export type Condition =
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition }
  | { flag: string }
  | { clue: string }
  | { item: string }
  | { hadItem: string }
  | { trait: string }
  | { met: string }
  | { trust: string; min?: number; max?: number }
  | { objective: string; is: ObjectiveStatus }
  | { at: string }
  | { chapterAtLeast: number }
  | { turnAtLeast: number }
  | { cluesAtLeast: number };

export type EndingKind = "luminoso" | "agridoce" | "sombrio" | "estranho";

export interface ScenarioTrait {
  id: string;
  label: string;
  description: string;
  startItems?: string[];
  startTrust?: Record<string, number>;
}

export interface ScenarioLocation {
  id: string;
  name: string;
  chapter: number;
  description: string;
  /** Condição para entrar. Validada pelo motor, não só pelo narrador. */
  requires?: Condition;
}

export interface ScenarioCharacter {
  id: string;
  name: string;
  role: string;
  description: string;
  initialTrust: number;
}

export interface ScenarioItem {
  id: string;
  name: string;
  description: string;
}

export interface ScenarioClue {
  id: string;
  title: string;
  description: string;
  /** Pistas que precisam ter sido descobertas antes desta. */
  requires?: string[];
}

export interface ScenarioObjective {
  id: string;
  title: string;
  initial: "hidden" | "active";
}

export interface ScenarioDecision {
  id: string;
  label: string;
}

export interface ScenarioEnding {
  id: string;
  title: string;
  kind: EndingKind;
  priority: number;
  requires: Condition;
  /** Capítulo mínimo para este final; padrão: último capítulo. */
  minChapter?: number;
  epilogue: string;
}

/**
 * Storylet: um trecho de conteúdo autoral usado pelo narrador
 * demonstrativo. Fica disponível quando o jogador está no local e a
 * condição é verdadeira. Narradores com IA real recebem o cenário, mas não
 * precisam usar storylets.
 */
export interface Storylet {
  id: string;
  at: string;
  label: string;
  title: string;
  text: string;
  keywords: string[];
  kind?: "scene" | "move";
  when?: Condition;
  /** Padrão: true para cenas, false para deslocamentos. */
  once?: boolean;
  priority?: number;
  variants?: { when: Condition; text: string }[];
  effects?: ProposedEvent[];
  chapter?: number;
  memory?: string[];
  /** Ao ser escolhido, propõe o final elegível de maior prioridade. */
  ending?: boolean;
  /** Se false, só pode ser acionado pela escolha sugerida (padrão: true). */
  allowFreeText?: boolean;
}

export interface ScenarioDefinition {
  id: string;
  title: string;
  tagline: string;
  summary: string;
  setting: string;
  /** Cor de destaque (hex) do cenário. */
  accent: string;
  tone: string;
  narratorNotes: string[];
  chapters: { number: number; title: string }[];
  minTurnsForEnding: number;
  traits: ScenarioTrait[];
  locations: ScenarioLocation[];
  characters: ScenarioCharacter[];
  items: ScenarioItem[];
  clues: ScenarioClue[];
  objectives: ScenarioObjective[];
  decisions: ScenarioDecision[];
  flags?: string[];
  endings: ScenarioEnding[];
  start: { location: string; title: string; intro: string; items: string[] };
  storylets: Storylet[];
}

export type ScenarioRegistry = ReadonlyMap<string, ScenarioDefinition>;

export function doneFlag(storyletId: string): string {
  return `done:${storyletId}`;
}

export function lastChapter(scenario: ScenarioDefinition): number {
  return Math.max(...scenario.chapters.map((c) => c.number));
}

const flagCache = new WeakMap<ScenarioDefinition, ReadonlySet<string>>();

/** Conjunto de flags que o motor aceita para este cenário (memoizado). */
export function allowedFlags(scenario: ScenarioDefinition): ReadonlySet<string> {
  const cached = flagCache.get(scenario);
  if (cached) return cached;
  const flags = new Set<string>(scenario.flags ?? []);
  for (const decision of scenario.decisions) flags.add(decision.id);
  for (const storylet of scenario.storylets) flags.add(doneFlag(storylet.id));
  flagCache.set(scenario, flags);
  return flags;
}
