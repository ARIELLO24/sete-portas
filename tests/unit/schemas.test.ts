import { describe, expect, it } from "vitest";
import {
  LIMITS,
  NarrativeResponseSchema,
  PlayerActionSchema,
  PlayerNameSchema,
  TurnRequestSchema,
} from "@/domain/schemas";

const valid = {
  sceneTitle: "Título",
  narrative: "Texto da cena.",
  choices: [
    { id: "a", label: "A" },
    { id: "b", label: "B" },
  ],
  proposedEvents: [{ type: "discover_clue", clueId: "x" }],
  memoryFacts: [],
};

describe("contrato do narrador", () => {
  it("aceita uma resposta válida", () => {
    expect(NarrativeResponseSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ["menos de 2 escolhas", { ...valid, choices: [{ id: "a", label: "A" }] }],
    ["mais de 4 escolhas", { ...valid, choices: "abcde".split("").map((id) => ({ id, label: id })) }],
    ["escolhas com ID repetido", { ...valid, choices: [{ id: "a", label: "A" }, { id: "a", label: "B" }] }],
    ["narrativa longa demais", { ...valid, narrative: "x".repeat(LIMITS.narrative + 1) }],
    ["evento desconhecido", { ...valid, proposedEvents: [{ type: "run_command", command: "rm -rf" }] }],
    ["eventos demais", { ...valid, proposedEvents: Array.from({ length: 9 }, () => valid.proposedEvents[0]) }],
    ["delta de relação exagerado", { ...valid, proposedEvents: [{ type: "update_relationship", characterId: "a", delta: 5 }] }],
    ["ID com caracteres inválidos", { ...valid, choices: [{ id: "<script>", label: "A" }, { id: "b", label: "B" }] }],
    ["campo ausente", { ...valid, narrative: undefined }],
  ])("rejeita %s", (_label, payload) => {
    expect(NarrativeResponseSchema.safeParse(payload).success).toBe(false);
  });
});

describe("ações do jogador", () => {
  it("limita o tamanho da ação livre", () => {
    expect(PlayerActionSchema.safeParse({ type: "free", text: "x".repeat(LIMITS.freeTextMax + 1) }).success).toBe(false);
    expect(PlayerActionSchema.safeParse({ type: "free", text: "a" }).success).toBe(false);
    expect(PlayerActionSchema.safeParse({ type: "free", text: "  examinar o relógio  " }).success).toBe(true);
  });

  it("valida a requisição de turno", () => {
    const ok = { sessionId: "sessao-123456", actionId: "acao-12345678", expectedRevision: 1, action: { type: "choice", choiceId: "a" } };
    expect(TurnRequestSchema.safeParse(ok).success).toBe(true);
    expect(TurnRequestSchema.safeParse({ ...ok, expectedRevision: -1 }).success).toBe(false);
    expect(TurnRequestSchema.safeParse({ ...ok, sessionId: "../../etc" }).success).toBe(false);
  });

  it("valida o nome do personagem", () => {
    expect(PlayerNameSchema.safeParse("Maria José").success).toBe(true);
    expect(PlayerNameSchema.safeParse("D'Ávila-Souza").success).toBe(true);
    expect(PlayerNameSchema.safeParse("").success).toBe(false);
    expect(PlayerNameSchema.safeParse("<b>x</b>").success).toBe(false);
    expect(PlayerNameSchema.safeParse("x".repeat(25)).success).toBe(false);
  });
});
