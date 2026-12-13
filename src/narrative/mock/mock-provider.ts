import { evaluate } from "@/domain/conditions";
import type { NarrativeContext } from "@/domain/context";
import { applyEvents, bestEligibleEnding } from "@/domain/engine";
import type { NarrativeProvider } from "@/domain/ports";
import {
  doneFlag,
  lastChapter,
  type ScenarioDefinition,
  type ScenarioRegistry,
  type Storylet,
} from "@/domain/scenario";
import {
  LIMITS,
  type CanonicalState,
  type Choice,
  type NarrativeResponse,
  type ProposedEvent,
} from "@/domain/schemas";
import { fillTemplate, stableHash } from "@/domain/text";
import { detectIntent, matchStorylet, type Intent } from "./intent";

const LOOK_CHOICE: Choice = { id: "observar", label: "Observar os arredores com atenção" };
const WAIT_CHOICE: Choice = { id: "esperar", label: "Esperar em silêncio e ouvir" };

/**
 * Narrador demonstrativo: determinístico, sem rede e sem custo. Usa os
 * storylets do cenário e devolve o mesmo contrato estruturado de uma IA real,
 * passando pela mesma validação do motor.
 */
export class MockNarrativeProvider implements NarrativeProvider {
  readonly id = "mock";
  readonly label = "Narrador demonstrativo";
  readonly isDemo = true;

  constructor(
    private readonly scenarios: ScenarioRegistry,
    private readonly options: { latencyMs?: number } = {},
  ) {}

  async generate(context: NarrativeContext, signal: AbortSignal): Promise<NarrativeResponse> {
    if (this.options.latencyMs) await delay(this.options.latencyMs, signal);
    const scenario = this.scenarios.get(context.scenario.id);
    if (!scenario) throw new Error("cenário desconhecido");
    return narrate(scenario, context);
  }
}

export function narrate(scenario: ScenarioDefinition, context: NarrativeContext): NarrativeResponse {
  const canonical = context.canonical;
  const vars = { nome: canonical.player.name };
  const action = context.playerAction;

  // O motor incrementa o turno antes de aplicar eventos; simulamos o mesmo.
  const simulated: CanonicalState = {
    ...structuredClone(canonical),
    turn: canonical.turn + (action.kind === "start" ? 0 : 1),
  };

  let storylet: Storylet | undefined;
  let fallback: { title: string; text: string } | undefined;

  if (action.kind === "start") {
    const trait = scenario.traits.find((t) => t.id === canonical.player.traitId);
    fallback = {
      title: scenario.start.title,
      text: fillTemplate(scenario.start.intro, { ...vars, oficio: trait?.label.toLowerCase() ?? "" }),
    };
  } else if (action.kind === "choice") {
    if (action.choiceId === LOOK_CHOICE.id) fallback = look(scenario, simulated);
    else if (action.choiceId === WAIT_CHOICE.id) fallback = wait(scenario, simulated);
    else {
      storylet = scenario.storylets.find((s) => s.id === action.choiceId);
      if (!storylet || !isAvailable(storylet, simulated)) {
        storylet = undefined;
        fallback = {
          title: "Um instante de hesitação",
          text: "O momento para isso parece ter passado. Você respira fundo e reavalia a situação.",
        };
      }
    }
  } else {
    const available = availableStorylets(scenario, simulated).filter(
      (s) => s.allowFreeText !== false,
    );
    storylet = matchStorylet(action.text, available);
    if (!storylet) fallback = freeActionFallback(scenario, simulated, detectIntent(action.text));
  }

  let events: ProposedEvent[] = [];
  let title: string;
  let text: string;
  let memoryFacts: string[] = [];

  if (storylet) {
    events = [...(storylet.effects ?? [])];
    if (storylet.once ?? storylet.kind !== "move") {
      events.push({ type: "set_flag", flagId: doneFlag(storylet.id) });
    }
    events = events.slice(0, LIMITS.maxEvents);
    title = storylet.title;
    const variant = storylet.variants?.find((v) => evaluate(v.when, simulated));
    text = fillTemplate(variant?.text ?? storylet.text, vars);
    memoryFacts = (storylet.memory ?? []).map((m) => fillTemplate(m, vars));
  } else {
    title = fallback!.title;
    text = fallback!.text;
  }

  const after = applyEvents(simulated, scenario, events).state;

  // Capítulo sugerido: o do local atual ou o declarado no storylet.
  const locationChapter = scenario.locations.find((l) => l.id === after.location)?.chapter ?? 1;
  const targetChapter = Math.min(
    Math.max(locationChapter, storylet?.chapter ?? 1),
    lastChapter(scenario),
  );
  const chapterHint = targetChapter > after.chapter ? after.chapter + 1 : undefined;
  if (chapterHint) after.chapter = chapterHint;

  let endingProposal: NarrativeResponse["endingProposal"];
  if (storylet?.ending) {
    const ending = bestEligibleEnding(after, scenario);
    if (ending) endingProposal = { endingId: ending.id };
  }

  const choices = suggestChoices(scenario, after);
  return {
    sceneTitle: title,
    narrative: text,
    choices,
    actionHints: suggestHints(scenario, after, choices),
    proposedEvents: events,
    memoryFacts: memoryFacts.slice(0, LIMITS.maxMemoryFacts),
    ...(chapterHint ? { chapterHint } : {}),
    ...(endingProposal ? { endingProposal } : {}),
  };
}

/* ------------------------------------------------------------------ */

export function isAvailable(storylet: Storylet, state: CanonicalState): boolean {
  if (storylet.at !== state.location) return false;
  const once = storylet.once ?? storylet.kind !== "move";
  if (once && state.flags.includes(doneFlag(storylet.id))) return false;
  return evaluate(storylet.when, state);
}

export function availableStorylets(scenario: ScenarioDefinition, state: CanonicalState): Storylet[] {
  return scenario.storylets
    .map((storylet, index) => ({ storylet, index }))
    .filter(({ storylet }) => isAvailable(storylet, state))
    .sort(
      (a, b) =>
        (b.storylet.priority ?? (b.storylet.kind === "move" ? 1 : 5)) -
          (a.storylet.priority ?? (a.storylet.kind === "move" ? 1 : 5)) || a.index - b.index,
    )
    .map(({ storylet }) => storylet);
}

/**
 * Três sugestões: até duas cenas e um deslocamento (priorizando locais com
 * algo novo a descobrir). Completa com observar/esperar se faltar opção.
 */
export function suggestChoices(scenario: ScenarioDefinition, state: CanonicalState): Choice[] {
  const available = availableStorylets(scenario, state);
  const scenes = available.filter((s) => s.kind !== "move");
  const moves = available
    .filter((s) => s.kind === "move")
    .map((move, index) => ({ move, index, fresh: destinationHasNews(scenario, state, move) }))
    .sort((a, b) => Number(b.fresh) - Number(a.fresh) || a.index - b.index)
    .map((m) => m.move);

  const picked: Storylet[] = [];
  const sceneSlots = moves.length ? 2 : 3;
  picked.push(...scenes.slice(0, sceneSlots));
  picked.push(...moves.slice(0, 3 - picked.length));
  if (picked.length < 3) picked.push(...scenes.slice(sceneSlots, sceneSlots + 3 - picked.length));

  const choices: Choice[] = picked.map((s) => ({ id: s.id, label: s.label }));
  if (choices.length < 3) choices.push(LOOK_CHOICE);
  if (choices.length < LIMITS.minChoices) choices.push(WAIT_CHOICE);
  return choices.slice(0, 3);
}

/**
 * Ideias para a ação livre: o que existe na cena mas não está entre as
 * escolhas sugeridas (cenas primeiro, depois caminhos). Sempre algo que o
 * interpretador entende.
 */
export function suggestHints(scenario: ScenarioDefinition, state: CanonicalState, choices: Choice[]): string[] {
  const shown = new Set(choices.map((c) => c.id));
  const hidden = availableStorylets(scenario, state).filter((s) => !shown.has(s.id) && s.allowFreeText !== false);
  const ordered = [...hidden.filter((s) => s.kind !== "move"), ...hidden.filter((s) => s.kind === "move")];
  const hints = ordered.slice(0, 3).map((s) => s.label.charAt(0).toLowerCase() + s.label.slice(1));
  for (const generic of ["observar os arredores com atenção", "esperar em silêncio e ouvir"]) {
    if (hints.length >= 2) break;
    hints.push(generic);
  }
  return hints.slice(0, LIMITS.maxActionHints);
}

function destinationHasNews(
  scenario: ScenarioDefinition,
  state: CanonicalState,
  move: Storylet,
): boolean {
  const change = move.effects?.find((e) => e.type === "change_location");
  if (!change || change.type !== "change_location") return false;
  const there: CanonicalState = { ...state, location: change.locationId };
  return availableStorylets(scenario, there).some((s) => s.kind !== "move");
}

function look(scenario: ScenarioDefinition, state: CanonicalState) {
  const location = scenario.locations.find((l) => l.id === state.location)!;
  const hint = availableStorylets(scenario, state).find((s) => s.kind !== "move");
  const exits = availableStorylets(scenario, state)
    .filter((s) => s.kind === "move")
    .map((s) => s.label.replace(/^(Ir|Voltar|Seguir|Subir|Descer|Entrar)\s+/i, "").replace(/\.$/, ""));
  return {
    title: location.name,
    text: [
      location.description,
      hint ? `Algo chama sua atenção: ${hint.label.charAt(0).toLowerCase()}${hint.label.slice(1)}.` : "",
      exits.length ? `Daqui é possível seguir: ${exits.join("; ")}.` : "",
    ]
      .filter(Boolean)
      .join("\n\n"),
  };
}

function wait(scenario: ScenarioDefinition, state: CanonicalState) {
  const location = scenario.locations.find((l) => l.id === state.location)!;
  return {
    title: location.name,
    text: "Você espera. O tempo passa devagar, e o lugar parece prender a respiração com você. Nada muda — mas agora você percebe melhor os detalhes ao redor.",
  };
}

const FALLBACKS: Record<Intent, string[]> = {
  examine: [
    "Você examina com cuidado, mas não encontra nada além do que já sabia.",
    "Seus olhos percorrem cada detalhe. Nada novo se revela — por enquanto.",
  ],
  talk: [
    "Você chama, mas ninguém por perto parece disposto a conversar sobre isso agora.",
    "As palavras saem, mas não encontram eco. Talvez seja preciso outra abordagem.",
  ],
  use: [
    "Você tenta, mas não há como fazer isso aqui. Talvez em outro lugar, ou com outro objeto.",
    "Não parece o momento nem o lugar certo para isso.",
  ],
  move: [
    "Você procura o caminho, mas ele não leva aonde imagina. As saídas daqui são outras.",
    "Esse caminho não está ao seu alcance agora.",
  ],
  take: [
    "Não há nada assim ao alcance das suas mãos.",
    "Você procura, mas não encontra o que quer pegar.",
  ],
  wait: [
    "Você espera um pouco. O silêncio diz mais do que parece, mas nada muda.",
  ],
  unknown: [
    "Você hesita, sem saber exatamente como fazer isso. A situação pede algo mais concreto.",
    "A ideia não se transforma em ação. Talvez examinar, conversar ou seguir para outro lugar ajude.",
  ],
};

function freeActionFallback(scenario: ScenarioDefinition, state: CanonicalState, intent: Intent) {
  if (intent === "examine") {
    const base = look(scenario, state);
    return { title: base.title, text: base.text };
  }
  if (intent === "wait") return wait(scenario, state);
  const options = FALLBACKS[intent];
  const location = scenario.locations.find((l) => l.id === state.location)!;
  return {
    title: location.name,
    text: `${options[stableHash(`${state.turn}:${intent}`) % options.length]}`,
  };
}

function delay(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new Error("aborted"));
    });
  });
}
