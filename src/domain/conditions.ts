import type { CanonicalState } from "./schemas";
import type { Condition } from "./scenario";

export function evaluate(condition: Condition | undefined, state: CanonicalState): boolean {
  if (!condition) return true;
  if ("all" in condition) return condition.all.every((c) => evaluate(c, state));
  if ("any" in condition) return condition.any.some((c) => evaluate(c, state));
  if ("not" in condition) return !evaluate(condition.not, state);
  if ("flag" in condition) return state.flags.includes(condition.flag);
  if ("clue" in condition) return state.discoveredClues.includes(condition.clue);
  if ("item" in condition) return state.inventory.includes(condition.item);
  if ("hadItem" in condition) return state.obtainedItems.includes(condition.hadItem);
  if ("trait" in condition) return state.player.traitId === condition.trait;
  if ("met" in condition) return state.characters[condition.met]?.met === true;
  if ("trust" in condition) {
    const value = state.relationships[condition.trust] ?? 0;
    if (condition.min !== undefined && value < condition.min) return false;
    if (condition.max !== undefined && value > condition.max) return false;
    return true;
  }
  if ("objective" in condition) return state.objectives[condition.objective] === condition.is;
  if ("at" in condition) return state.location === condition.at;
  if ("chapterAtLeast" in condition) return state.chapter >= condition.chapterAtLeast;
  if ("turnAtLeast" in condition) return state.turn >= condition.turnAtLeast;
  if ("cluesAtLeast" in condition) return state.discoveredClues.length >= condition.cluesAtLeast;
  const exhaustive: never = condition;
  throw new Error(`condição desconhecida: ${JSON.stringify(exhaustive)}`);
}

/** Lista as referências (por tipo) usadas numa condição, para validação de cenário. */
export function collectReferences(
  condition: Condition | undefined,
  out: { flags: string[]; clues: string[]; items: string[]; traits: string[]; characters: string[]; objectives: string[]; locations: string[] } = {
    flags: [],
    clues: [],
    items: [],
    traits: [],
    characters: [],
    objectives: [],
    locations: [],
  },
) {
  if (!condition) return out;
  if ("all" in condition) condition.all.forEach((c) => collectReferences(c, out));
  else if ("any" in condition) condition.any.forEach((c) => collectReferences(c, out));
  else if ("not" in condition) collectReferences(condition.not, out);
  else if ("flag" in condition) out.flags.push(condition.flag);
  else if ("clue" in condition) out.clues.push(condition.clue);
  else if ("item" in condition) out.items.push(condition.item);
  else if ("hadItem" in condition) out.items.push(condition.hadItem);
  else if ("trait" in condition) out.traits.push(condition.trait);
  else if ("met" in condition) out.characters.push(condition.met);
  else if ("trust" in condition) out.characters.push(condition.trust);
  else if ("objective" in condition) out.objectives.push(condition.objective);
  else if ("at" in condition) out.locations.push(condition.at);
  return out;
}
