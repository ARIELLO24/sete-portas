import { describe, expect, it } from "vitest";
import { validateScenario } from "@/domain/validate-scenario";
import { SCENARIOS } from "@/scenarios";
import { exploreEndings } from "./explore";
import { playPath, startPure } from "./helpers";

describe.each(SCENARIOS.map((s) => [s.id, s] as const))("cenário %s", (_id, scenario) => {
  it("é íntegro (referências, limites e IDs únicos)", () => {
    expect(validateScenario(scenario)).toEqual([]);
  });

  it("tem ao menos 3 finais distintos", () => {
    expect(scenario.endings.length).toBeGreaterThanOrEqual(3);
  });

  it("todos os finais são alcançáveis pelas escolhas sugeridas, sem conclusão prematura", () => {
    const reached = new Map<string, { trait: string; path: string[] }>();
    for (const trait of scenario.traits) {
      const { endings } = exploreEndings(scenario, trait.id);
      for (const [id, path] of endings) if (!reached.has(id)) reached.set(id, { trait: trait.id, path });
      if (reached.size === scenario.endings.length) break;
    }
    const missing = scenario.endings.map((e) => e.id).filter((id) => !reached.has(id));
    expect(missing).toEqual([]);

    for (const [endingId, { trait, path }] of reached) {
      expect(path.length).toBeGreaterThanOrEqual(scenario.minTurnsForEnding);
      // O caminho encontrado na busca canônica também funciona no motor completo.
      const final = playPath(startPure(scenario, trait), scenario, path);
      expect(final.ending?.endingId).toBe(endingId);
    }
  }, 120_000);

  it("cada ofício alcança pelo menos um final", () => {
    for (const trait of scenario.traits) {
      const { endings } = exploreEndings(scenario, trait.id, { stopAfter: 1 });
      expect(endings.size, `ofício ${trait.id}`).toBeGreaterThan(0);
    }
  }, 120_000);
});
