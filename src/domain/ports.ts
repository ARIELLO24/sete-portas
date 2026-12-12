import type { NarrativeContext } from "./context";
import type { GameState } from "./schemas";

/**
 * Provedor de narrativa substituível. A resposta é tratada como não
 * confiável: o serviço valida com Zod e o motor decide o que aplicar.
 */
export interface NarrativeProvider {
  readonly id: string;
  readonly label: string;
  /** true quando não usa IA real (modo demonstrativo). */
  readonly isDemo: boolean;
  generate(context: NarrativeContext, signal: AbortSignal): Promise<unknown>;
}

export class SaveConflictError extends Error {
  constructor(message = "A partida foi alterada em outro lugar.") {
    super(message);
    this.name = "SaveConflictError";
  }
}

export interface SaveSummary {
  sessionId: string;
  scenarioId: string;
  playerName: string;
  chapter: number;
  turn: number;
  endingId: string | null;
  updatedAt: string;
}

export interface SaveRepository {
  list(): Promise<SaveSummary[]>;
  load(sessionId: string): Promise<GameState | null>;
  /**
   * Grava com controle otimista: `expectedRevision` é a revisão gravada
   * atualmente (-1 para uma partida nova). Lança SaveConflictError se diferir.
   */
  save(state: GameState, expectedRevision: number): Promise<void>;
  delete(sessionId: string): Promise<void>;
}

export function toSummary(state: GameState): SaveSummary {
  return {
    sessionId: state.sessionId,
    scenarioId: state.scenarioId,
    playerName: state.player.name,
    chapter: state.chapter,
    turn: state.turn,
    endingId: state.ending?.endingId ?? null,
    updatedAt: state.updatedAt,
  };
}
