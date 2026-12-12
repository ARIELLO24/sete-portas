import { describe, expect, it } from "vitest";
import {
  applyEvents,
  applyTurn,
  assertActionAllowed,
  createGame,
  EngineError,
  toCanonical,
  validateEnding,
} from "@/domain/engine";
import type { NarrativeResponse } from "@/domain/schemas";
import { nevoeiro } from "@/scenarios/nevoeiro";
import { NOW, nextId, startPure } from "./helpers";

const base = () =>
  createGame(nevoeiro, { sessionId: "sessao-teste-1", playerName: "Ana", traitId: "cartografia", now: NOW });

const response = (overrides: Partial<NarrativeResponse> = {}): NarrativeResponse => ({
  sceneTitle: "Cena",
  narrative: "Algo acontece.",
  choices: [
    { id: "a", label: "Opção A" },
    { id: "b", label: "Opção B" },
  ],
  proposedEvents: [],
  memoryFacts: [],
  ...overrides,
});

describe("createGame", () => {
  it("monta o estado inicial com itens do cenário e do ofício", () => {
    const state = base();
    expect(state.inventory).toEqual(["carta_convite", "lanterna", "mapa_mares"]);
    expect(state.turn).toBe(0);
    expect(state.revision).toBe(0);
    expect(state.objectives.reacender_farol).toBe("hidden");
    expect(Object.values(state.characters).every((c) => !c.met)).toBe(true);
  });

  it("aplica confiança inicial do ofício", () => {
    const state = createGame(nevoeiro, { sessionId: "sessao-teste-2", playerName: "Ana", traitId: "medicina", now: NOW });
    expect(state.relationships.celeste).toBe(1);
  });

  it("rejeita ofício inexistente", () => {
    expect(() =>
      createGame(nevoeiro, { sessionId: "sessao-teste-3", playerName: "Ana", traitId: "pirataria", now: NOW }),
    ).toThrow(EngineError);
  });
});

describe("inventário", () => {
  it("impede objetos duplicados e objetos inexistentes", () => {
    const result = applyEvents(toCanonical(base()), nevoeiro, [
      { type: "add_item", itemId: "fosforos" },
      { type: "add_item", itemId: "fosforos" },
      { type: "add_item", itemId: "espada_laser" },
    ]);
    expect(result.state.inventory.filter((i) => i === "fosforos")).toHaveLength(1);
    expect(result.rejected.map((r) => r.reason)).toEqual(["objeto duplicado", "objeto inexistente"]);
  });

  it("não deixa obter de novo um objeto já usado", () => {
    const result = applyEvents(toCanonical(base()), nevoeiro, [
      { type: "add_item", itemId: "fosforos" },
      { type: "remove_item", itemId: "fosforos" },
      { type: "add_item", itemId: "fosforos" },
    ]);
    expect(result.state.inventory).not.toContain("fosforos");
    expect(result.rejected[0].reason).toBe("objeto já obtido antes");
  });

  it("não remove o que não está no inventário", () => {
    const result = applyEvents(toCanonical(base()), nevoeiro, [{ type: "remove_item", itemId: "chave_bronze" }]);
    expect(result.rejected).toHaveLength(1);
  });
});

describe("relações", () => {
  it("exige conhecer o personagem antes de mudar a confiança", () => {
    const result = applyEvents(toCanonical(base()), nevoeiro, [
      { type: "update_relationship", characterId: "vera", delta: 2 },
      { type: "meet_character", characterId: "vera" },
      { type: "update_relationship", characterId: "vera", delta: 2 },
    ]);
    expect(result.rejected[0].reason).toBe("personagem ainda não conhecido");
    expect(result.state.relationships.vera).toBe(2);
  });

  it("limita a confiança entre -5 e 5", () => {
    const events = [
      { type: "meet_character" as const, characterId: "teo" },
      ...Array.from({ length: 6 }, () => ({ type: "update_relationship" as const, characterId: "teo", delta: 2 })),
    ];
    const result = applyEvents(toCanonical(base()), nevoeiro, events.slice(0, 8));
    expect(result.state.relationships.teo).toBe(5);
  });
});

describe("pistas, objetivos, locais e marcadores", () => {
  it("rejeita pistas repetidas ou inexistentes", () => {
    const result = applyEvents(toCanonical(base()), nevoeiro, [
      { type: "discover_clue", clueId: "relogio_parado" },
      { type: "discover_clue", clueId: "relogio_parado" },
      { type: "discover_clue", clueId: "pista_inventada" },
    ]);
    expect(result.state.discoveredClues).toEqual(["relogio_parado"]);
    expect(result.rejected).toHaveLength(2);
  });

  it("não reabre objetivos encerrados", () => {
    const result = applyEvents(toCanonical(base()), nevoeiro, [
      { type: "advance_objective", objectiveId: "encontrar_ilidio", status: "done" },
      { type: "advance_objective", objectiveId: "encontrar_ilidio", status: "active" },
    ]);
    expect(result.state.objectives.encontrar_ilidio).toBe("done");
    expect(result.rejected[0].reason).toBe("objetivo já encerrado");
  });

  it("bloqueia locais cujo acesso exige condição", () => {
    const blocked = applyEvents(toCanonical(base()), nevoeiro, [{ type: "change_location", locationId: "farol_topo" }]);
    expect(blocked.rejected[0].reason).toBe("acesso bloqueado");
    const allowed = applyEvents(toCanonical(base()), nevoeiro, [
      { type: "add_item", itemId: "chave_bronze" },
      { type: "change_location", locationId: "farol_base" },
    ]);
    expect(allowed.state.location).toBe("farol_base");
  });

  it("aceita só marcadores declarados no cenário", () => {
    const result = applyEvents(toCanonical(base()), nevoeiro, [
      { type: "set_flag", flagId: "acendeu_farol" },
      { type: "set_flag", flagId: "admin" },
    ]);
    expect(result.state.flags).toEqual(["acendeu_farol"]);
    expect(result.rejected[0].reason).toBe("marcador não declarado");
  });

  it("não muta o estado de entrada", () => {
    const canonical = toCanonical(base());
    const snapshot = structuredClone(canonical);
    applyEvents(canonical, nevoeiro, [{ type: "add_item", itemId: "fosforos" }]);
    expect(canonical).toEqual(snapshot);
  });
});

describe("finais", () => {
  it("rejeita conclusão prematura mesmo com a condição atendida", () => {
    const canonical = { ...toCanonical(base()), flags: ["acendeu_farol"], chapter: 3, turn: 2 };
    expect(validateEnding(canonical, nevoeiro, "recua")).toEqual({ ok: false, reason: "conclusão prematura" });
  });

  it("rejeita final antes do capítulo mínimo", () => {
    const canonical = { ...toCanonical(base()), flags: ["acendeu_farol"], chapter: 2, turn: 20 };
    expect(validateEnding(canonical, nevoeiro, "recua").ok).toBe(false);
  });

  it("aceita final com condições, turnos e capítulo atendidos", () => {
    const canonical = { ...toCanonical(base()), flags: ["acendeu_farol"], chapter: 3, turn: 20 };
    expect(validateEnding(canonical, nevoeiro, "recua").ok).toBe(true);
  });

  it("applyTurn ignora final inválido e mantém a aventura em andamento", () => {
    const state = startPure(nevoeiro);
    const result = applyTurn(state, nevoeiro, {
      action: { type: "choice", choiceId: state.pendingChoices[0].id },
      actionId: nextId(),
      response: response({ endingProposal: { endingId: "luz" } }),
      now: NOW,
    });
    expect(result.state.ending).toBeNull();
    expect(result.endingRejected).toBeDefined();
    expect(result.state.pendingChoices).toHaveLength(2);
  });
});

describe("applyTurn", () => {
  it("só avança um capítulo por vez", () => {
    const state = startPure(nevoeiro);
    const jump = applyTurn(state, nevoeiro, {
      action: { type: "choice", choiceId: state.pendingChoices[0].id },
      actionId: nextId(),
      response: response({ chapterHint: 3 }),
      now: NOW,
    });
    expect(jump.state.chapter).toBe(1);
    const advance = applyTurn(state, nevoeiro, {
      action: { type: "choice", choiceId: state.pendingChoices[0].id },
      actionId: nextId(),
      response: response({ chapterHint: 2 }),
      now: NOW,
    });
    expect(advance.state.chapter).toBe(2);
  });

  it("incrementa turno e revisão, registra histórico e não muta a entrada", () => {
    const state = startPure(nevoeiro);
    const snapshot = structuredClone(state);
    const actionId = nextId();
    const result = applyTurn(state, nevoeiro, {
      action: { type: "free", text: "olho ao redor" },
      actionId,
      response: response(),
      now: NOW,
    });
    expect(state).toEqual(snapshot);
    expect(result.state.turn).toBe(state.turn + 1);
    expect(result.state.revision).toBe(state.revision + 1);
    expect(result.state.history.at(-1)?.actionLabel).toBe("olho ao redor");
    expect(result.state.processedActions.at(-1)?.actionId).toBe(actionId);
  });

  it("rejeita escolha que não foi oferecida", () => {
    const state = startPure(nevoeiro);
    expect(() => assertActionAllowed(state, { type: "choice", choiceId: "topo_acender" })).toThrow(
      "Essa opção não está disponível agora.",
    );
  });

  it("rejeita ações depois do final", () => {
    const state = { ...startPure(nevoeiro), ending: { endingId: "luz", turn: 10 } };
    expect(() => assertActionAllowed(state, { type: "free", text: "continuar" })).toThrow("concluída");
  });

  it("deduplica e limita fatos de memória", () => {
    const state = startPure(nevoeiro);
    const result = applyTurn(state, nevoeiro, {
      action: { type: "free", text: "pensar" },
      actionId: nextId(),
      response: response({ memoryFacts: ["Fato A", "Fato A", "Fato B"] }),
      now: NOW,
    });
    expect(result.state.memory.facts).toEqual(["Fato A", "Fato B"]);
  });
});
