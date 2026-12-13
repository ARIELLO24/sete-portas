import { z } from "zod";

/**
 * Limites globais do contrato. Tudo que entra (ação do jogador, resposta do
 * narrador, save carregado) é validado contra estes valores.
 */
export const LIMITS = {
  id: 64,
  sceneTitle: 80,
  narrative: 2500,
  choiceLabel: 120,
  minChoices: 2,
  maxChoices: 4,
  maxEvents: 8,
  maxMemoryFacts: 5,
  maxActionHints: 4,
  memoryFact: 200,
  freeTextMin: 2,
  freeTextMax: 280,
  playerNameMax: 24,
  historyKept: 60,
  factsKept: 40,
  journalKept: 200,
  processedActionsKept: 20,
  relationshipMin: -5,
  relationshipMax: 5,
  relationshipDelta: 2,
} as const;

export const SCHEMA_VERSION = 2 as const;

export const IdSchema = z
  .string()
  .min(1)
  .max(LIMITS.id)
  .regex(/^[a-z0-9_:-]+$/i, "identificador inválido");

export const SessionIdSchema = z
  .string()
  .min(8)
  .max(LIMITS.id)
  .regex(/^[a-z0-9-]+$/i, "identificador de sessão inválido");

export const PlayerNameSchema = z
  .string()
  .trim()
  .min(1, "Escolha um nome.")
  .max(LIMITS.playerNameMax, `Use no máximo ${LIMITS.playerNameMax} caracteres.`)
  .regex(
    /^\p{L}[\p{L}\p{M} '’-]*$/u,
    "Use apenas letras, espaços, hífen ou apóstrofo.",
  );

/* ------------------------------------------------------------------ */
/* Eventos propostos pelo narrador                                     */
/* ------------------------------------------------------------------ */

export const ProposedEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("discover_clue"), clueId: IdSchema }),
  z.object({ type: z.literal("add_item"), itemId: IdSchema }),
  z.object({ type: z.literal("remove_item"), itemId: IdSchema }),
  z.object({ type: z.literal("meet_character"), characterId: IdSchema }),
  z.object({
    type: z.literal("update_relationship"),
    characterId: IdSchema,
    delta: z
      .number()
      .int()
      .min(-LIMITS.relationshipDelta)
      .max(LIMITS.relationshipDelta)
      .refine((d) => d !== 0, "delta nulo"),
    reason: z.string().trim().max(140).optional(),
  }),
  z.object({
    type: z.literal("advance_objective"),
    objectiveId: IdSchema,
    status: z.enum(["active", "done", "failed"]),
  }),
  z.object({ type: z.literal("change_location"), locationId: IdSchema }),
  z.object({ type: z.literal("set_flag"), flagId: IdSchema }),
]);
export type ProposedEvent = z.infer<typeof ProposedEventSchema>;

export const ChoiceSchema = z.object({
  id: IdSchema,
  label: z.string().trim().min(1).max(LIMITS.choiceLabel),
});
export type Choice = z.infer<typeof ChoiceSchema>;

/* ------------------------------------------------------------------ */
/* Resposta estruturada do narrador (mock ou IA real)                  */
/* ------------------------------------------------------------------ */

export const NarrativeResponseSchema = z
  .object({
    sceneTitle: z.string().trim().min(1).max(LIMITS.sceneTitle),
    narrative: z.string().trim().min(1).max(LIMITS.narrative),
    choices: z
      .array(ChoiceSchema)
      .min(LIMITS.minChoices)
      .max(LIMITS.maxChoices),
    proposedEvents: z.array(ProposedEventSchema).max(LIMITS.maxEvents),
    memoryFacts: z
      .array(z.string().trim().min(1).max(LIMITS.memoryFact))
      .max(LIMITS.maxMemoryFacts),
    chapterHint: z.number().int().min(1).max(12).optional(),
    /** Sugestões de ação livre para a cena (ensinam o jogador a escrever). */
    actionHints: z.array(z.string().trim().min(2).max(LIMITS.choiceLabel)).max(LIMITS.maxActionHints).optional(),
    endingProposal: z.object({ endingId: IdSchema }).optional(),
  })
  .superRefine((value, ctx) => {
    const ids = new Set<string>();
    for (const choice of value.choices) {
      if (ids.has(choice.id)) {
        ctx.addIssue({ code: "custom", message: `escolha duplicada: ${choice.id}` });
      }
      ids.add(choice.id);
    }
  });
export type NarrativeResponse = z.infer<typeof NarrativeResponseSchema>;

/* ------------------------------------------------------------------ */
/* Ações do jogador                                                    */
/* ------------------------------------------------------------------ */

export const PlayerActionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("choice"), choiceId: IdSchema }),
  z.object({
    type: z.literal("free"),
    text: z
      .string()
      .trim()
      .min(LIMITS.freeTextMin, "Descreva a ação com um pouco mais de detalhe.")
      .max(LIMITS.freeTextMax, `Use no máximo ${LIMITS.freeTextMax} caracteres.`),
  }),
]);
export type PlayerAction = z.infer<typeof PlayerActionSchema>;

export const TurnRequestSchema = z.object({
  sessionId: SessionIdSchema,
  actionId: z.string().min(8).max(LIMITS.id).regex(/^[a-z0-9-]+$/i),
  expectedRevision: z.number().int().min(0),
  action: PlayerActionSchema,
});
export type TurnRequest = z.infer<typeof TurnRequestSchema>;

/* ------------------------------------------------------------------ */
/* Estado do jogo                                                      */
/* ------------------------------------------------------------------ */

export const ObjectiveStatusSchema = z.enum(["hidden", "active", "done", "failed"]);
export type ObjectiveStatus = z.infer<typeof ObjectiveStatusSchema>;

export const JournalEntrySchema = z.object({
  id: z.string().min(1).max(96),
  turn: z.number().int().min(0),
  kind: z.enum(["clue", "decision", "item", "relationship", "objective", "location", "note"]),
  text: z.string().max(400),
});
export type JournalEntry = z.infer<typeof JournalEntrySchema>;

export const TurnRecordSchema = z.object({
  id: z.string().min(1).max(LIMITS.id),
  turn: z.number().int().min(0),
  chapter: z.number().int().min(1),
  actionKind: z.enum(["start", "choice", "free"]),
  actionLabel: z.string().max(LIMITS.freeTextMax + 20),
  sceneTitle: z.string().max(LIMITS.sceneTitle),
  narrative: z.string().max(LIMITS.narrative),
});
export type TurnRecord = z.infer<typeof TurnRecordSchema>;

export const GameStateSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  sessionId: SessionIdSchema,
  scenarioId: IdSchema,
  revision: z.number().int().min(0),
  turn: z.number().int().min(0),
  chapter: z.number().int().min(1),
  location: IdSchema,
  player: z.object({ name: PlayerNameSchema, traitId: IdSchema }),
  inventory: z.array(IdSchema),
  obtainedItems: z.array(IdSchema),
  characters: z.record(IdSchema, z.object({ met: z.boolean() })),
  relationships: z.record(
    IdSchema,
    z.number().int().min(LIMITS.relationshipMin).max(LIMITS.relationshipMax),
  ),
  discoveredClues: z.array(IdSchema),
  flags: z.array(IdSchema),
  objectives: z.record(IdSchema, ObjectiveStatusSchema),
  pendingChoices: z.array(ChoiceSchema).max(LIMITS.maxChoices),
  actionHints: z.array(z.string().max(LIMITS.choiceLabel)).max(LIMITS.maxActionHints),
  journal: z.array(JournalEntrySchema).max(LIMITS.journalKept),
  history: z.array(TurnRecordSchema).max(LIMITS.historyKept),
  memory: z.object({
    summary: z.string().max(4000),
    facts: z.array(z.string().max(LIMITS.memoryFact)).max(LIMITS.factsKept),
  }),
  ending: z
    .object({ endingId: IdSchema, turn: z.number().int().min(0) })
    .nullable(),
  processedActions: z
    .array(z.object({ actionId: z.string().max(LIMITS.id), revision: z.number().int() }))
    .max(LIMITS.processedActionsKept),
  createdAt: z.string().max(40),
  updatedAt: z.string().max(40),
});
export type GameState = z.infer<typeof GameStateSchema>;

/** Parte do estado que regras, condições e narrador podem ler. */
export type CanonicalState = Pick<
  GameState,
  | "scenarioId"
  | "turn"
  | "chapter"
  | "location"
  | "player"
  | "inventory"
  | "obtainedItems"
  | "characters"
  | "relationships"
  | "discoveredClues"
  | "flags"
  | "objectives"
>;
