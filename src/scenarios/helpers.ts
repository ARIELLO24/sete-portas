import type { Condition, Storylet } from "@/domain/scenario";
import type { ProposedEvent } from "@/domain/schemas";

/** Deslocamento entre locais: repetível, prioridade baixa. */
export function move(
  id: string,
  from: string,
  to: string,
  label: string,
  title: string,
  text: string,
  extra: { when?: Condition; keywords?: string[]; variants?: Storylet["variants"] } = {},
): Storylet {
  return {
    id,
    at: from,
    label,
    title,
    text,
    kind: "move",
    keywords: extra.keywords ?? [],
    when: extra.when,
    variants: extra.variants,
    effects: [{ type: "change_location", locationId: to }],
  };
}

export const ev = {
  clue: (clueId: string): ProposedEvent => ({ type: "discover_clue", clueId }),
  add: (itemId: string): ProposedEvent => ({ type: "add_item", itemId }),
  remove: (itemId: string): ProposedEvent => ({ type: "remove_item", itemId }),
  meet: (characterId: string): ProposedEvent => ({ type: "meet_character", characterId }),
  trust: (characterId: string, delta: number, reason?: string): ProposedEvent => ({
    type: "update_relationship",
    characterId,
    delta,
    ...(reason ? { reason } : {}),
  }),
  objective: (objectiveId: string, status: "active" | "done" | "failed"): ProposedEvent => ({
    type: "advance_objective",
    objectiveId,
    status,
  }),
  flag: (flagId: string): ProposedEvent => ({ type: "set_flag", flagId }),
};
