import { collectReferences } from "./conditions";
import { allowedFlags, lastChapter, type Condition, type ScenarioDefinition } from "./scenario";
import { LIMITS, ProposedEventSchema } from "./schemas";

/**
 * Verifica a integridade de um cenário: referências existentes, limites do
 * contrato e IDs únicos. Retorna a lista de problemas (vazia = válido).
 */
export function validateScenario(scenario: ScenarioDefinition): string[] {
  const problems: string[] = [];
  const ids = {
    locations: new Set(scenario.locations.map((l) => l.id)),
    characters: new Set(scenario.characters.map((c) => c.id)),
    items: new Set(scenario.items.map((i) => i.id)),
    clues: new Set(scenario.clues.map((c) => c.id)),
    objectives: new Set(scenario.objectives.map((o) => o.id)),
    traits: new Set(scenario.traits.map((t) => t.id)),
    flags: allowedFlags(scenario),
  };

  const checkUnique = (label: string, list: { id: string }[]) => {
    const seen = new Set<string>();
    for (const { id } of list) {
      if (seen.has(id)) problems.push(`${label} duplicado: ${id}`);
      seen.add(id);
    }
  };
  checkUnique("local", scenario.locations);
  checkUnique("personagem", scenario.characters);
  checkUnique("objeto", scenario.items);
  checkUnique("pista", scenario.clues);
  checkUnique("storylet", scenario.storylets);
  checkUnique("final", scenario.endings);

  const checkCondition = (where: string, condition: Condition | undefined) => {
    const refs = collectReferences(condition);
    refs.flags.forEach((f) => ids.flags.has(f) || problems.push(`${where}: flag desconhecida ${f}`));
    refs.clues.forEach((c) => ids.clues.has(c) || problems.push(`${where}: pista desconhecida ${c}`));
    refs.items.forEach((i) => ids.items.has(i) || problems.push(`${where}: objeto desconhecido ${i}`));
    refs.traits.forEach((t) => ids.traits.has(t) || problems.push(`${where}: ofício desconhecido ${t}`));
    refs.characters.forEach((c) => ids.characters.has(c) || problems.push(`${where}: personagem desconhecido ${c}`));
    refs.objectives.forEach((o) => ids.objectives.has(o) || problems.push(`${where}: objetivo desconhecido ${o}`));
    refs.locations.forEach((l) => ids.locations.has(l) || problems.push(`${where}: local desconhecido ${l}`));
  };

  if (!ids.locations.has(scenario.start.location)) problems.push("local inicial inexistente");
  scenario.start.items.forEach((i) => ids.items.has(i) || problems.push(`objeto inicial desconhecido ${i}`));
  for (const trait of scenario.traits) {
    (trait.startItems ?? []).forEach((i) => ids.items.has(i) || problems.push(`ofício ${trait.id}: objeto ${i}`));
    Object.keys(trait.startTrust ?? {}).forEach(
      (c) => ids.characters.has(c) || problems.push(`ofício ${trait.id}: personagem ${c}`),
    );
  }
  for (const location of scenario.locations) checkCondition(`local ${location.id}`, location.requires);
  for (const clue of scenario.clues) {
    (clue.requires ?? []).forEach((r) => ids.clues.has(r) || problems.push(`pista ${clue.id}: requisito ${r}`));
  }
  for (const ending of scenario.endings) {
    checkCondition(`final ${ending.id}`, ending.requires);
    if ((ending.minChapter ?? 1) > lastChapter(scenario)) problems.push(`final ${ending.id}: capítulo mínimo`);
  }

  for (const storylet of scenario.storylets) {
    const where = `storylet ${storylet.id}`;
    if (!ids.locations.has(storylet.at)) problems.push(`${where}: local ${storylet.at}`);
    if (storylet.label.length > LIMITS.choiceLabel) problems.push(`${where}: rótulo longo`);
    if (storylet.title.length > LIMITS.sceneTitle) problems.push(`${where}: título longo`);
    if (storylet.text.length > LIMITS.narrative) problems.push(`${where}: texto longo`);
    if ((storylet.effects?.length ?? 0) > LIMITS.maxEvents - 1) problems.push(`${where}: eventos demais`);
    if ((storylet.memory?.length ?? 0) > LIMITS.maxMemoryFacts) problems.push(`${where}: memória demais`);
    if (storylet.keywords.length === 0) problems.push(`${where}: sem palavras-chave`);
    checkCondition(where, storylet.when);
    storylet.variants?.forEach((v, i) => {
      checkCondition(`${where} variante ${i}`, v.when);
      if (v.text.length > LIMITS.narrative) problems.push(`${where}: variante longa`);
    });
    for (const effect of storylet.effects ?? []) {
      if (!ProposedEventSchema.safeParse(effect).success) problems.push(`${where}: efeito inválido`);
      switch (effect.type) {
        case "discover_clue":
          if (!ids.clues.has(effect.clueId)) problems.push(`${where}: pista ${effect.clueId}`);
          break;
        case "add_item":
        case "remove_item":
          if (!ids.items.has(effect.itemId)) problems.push(`${where}: objeto ${effect.itemId}`);
          break;
        case "meet_character":
        case "update_relationship":
          if (!ids.characters.has(effect.characterId)) problems.push(`${where}: personagem ${effect.characterId}`);
          break;
        case "advance_objective":
          if (!ids.objectives.has(effect.objectiveId)) problems.push(`${where}: objetivo ${effect.objectiveId}`);
          break;
        case "change_location":
          if (!ids.locations.has(effect.locationId)) problems.push(`${where}: local ${effect.locationId}`);
          break;
        case "set_flag":
          if (!ids.flags.has(effect.flagId)) problems.push(`${where}: flag ${effect.flagId}`);
          break;
      }
    }
  }
  return problems;
}
