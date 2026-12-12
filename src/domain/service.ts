import { buildNarrativeContext } from "./context";
import {
  applyTurn,
  assertActionAllowed,
  createGame,
  EngineError,
  type TurnAction,
  type TurnResult,
} from "./engine";
import { SaveConflictError, type NarrativeProvider, type SaveRepository } from "./ports";
import type { ScenarioRegistry } from "./scenario";
import {
  NarrativeResponseSchema,
  PlayerNameSchema,
  TurnRequestSchema,
  type GameState,
  type NarrativeResponse,
} from "./schemas";

export type TurnErrorCode =
  | "invalid_request"
  | "not_found"
  | "conflict"
  | "invalid_action"
  | "concluded"
  | "provider_timeout"
  | "provider_invalid"
  | "provider_error"
  | "storage_error";

export type TurnOutcome =
  | ({ ok: true; replayed: boolean } & TurnResult)
  | { ok: false; code: TurnErrorCode; message: string; state?: GameState };

export interface GameServiceOptions {
  repository: SaveRepository;
  provider: NarrativeProvider;
  scenarios: ScenarioRegistry;
  now?: () => string;
  /** Tempo máximo por chamada ao provedor. */
  timeoutMs?: number;
  /** Tentativas totais quando a resposta é inválida (timeouts não são repetidos). */
  maxAttempts?: number;
}

const MESSAGES: Record<TurnErrorCode, string> = {
  invalid_request: "A ação enviada não é válida.",
  not_found: "Partida não encontrada. Ela pode ter sido apagada.",
  conflict: "A partida mudou desde a última leitura. Recarregamos o estado mais recente.",
  invalid_action: "Essa ação não está disponível agora.",
  concluded: "Esta aventura já foi concluída.",
  provider_timeout: "O narrador demorou demais para responder. Nada foi alterado; tente de novo.",
  provider_invalid: "O narrador respondeu num formato inválido. Nada foi alterado; tente de novo.",
  provider_error: "O narrador está indisponível no momento. Nada foi alterado.",
  storage_error: "Não foi possível salvar a partida neste navegador.",
};

export class GameService {
  private readonly repository: SaveRepository;
  private readonly provider: NarrativeProvider;
  private readonly scenarios: ScenarioRegistry;
  private readonly now: () => string;
  private readonly timeoutMs: number;
  private readonly maxAttempts: number;
  private readonly locks = new Map<string, Promise<unknown>>();

  constructor(options: GameServiceOptions) {
    this.repository = options.repository;
    this.provider = options.provider;
    this.scenarios = options.scenarios;
    this.now = options.now ?? (() => new Date().toISOString());
    this.timeoutMs = options.timeoutMs ?? 15_000;
    this.maxAttempts = Math.max(1, Math.min(options.maxAttempts ?? 2, 3));
  }

  get providerInfo() {
    return { id: this.provider.id, label: this.provider.label, isDemo: this.provider.isDemo };
  }

  /** Cria a partida e gera a abertura. Nada é salvo se a abertura falhar. */
  async startGame(input: {
    sessionId: string;
    scenarioId: string;
    playerName: string;
    traitId: string;
  }): Promise<TurnOutcome> {
    const scenario = this.scenarios.get(input.scenarioId);
    if (!scenario) return this.fail("invalid_request", "Cenário desconhecido.");
    const name = PlayerNameSchema.safeParse(input.playerName);
    if (!name.success) return this.fail("invalid_request", name.error.issues[0]?.message);

    let initial: GameState;
    try {
      initial = createGame(scenario, {
        sessionId: input.sessionId,
        playerName: name.data,
        traitId: input.traitId,
        now: this.now(),
      });
    } catch (error) {
      return this.fail("invalid_request", error instanceof Error ? error.message : undefined);
    }

    return this.withLock(input.sessionId, async () => {
      const result = await this.runTurn(initial, { type: "start" }, `${input.sessionId}-start`);
      if (!result.ok) return result;
      try {
        await this.repository.save(result.state, -1);
      } catch (error) {
        return this.storageFailure(error);
      }
      return result;
    });
  }

  async playTurn(raw: unknown): Promise<TurnOutcome> {
    const parsed = TurnRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return this.fail("invalid_request", parsed.error.issues[0]?.message);
    }
    const request = parsed.data;

    return this.withLock(request.sessionId, async () => {
      let state: GameState | null;
      try {
        state = await this.repository.load(request.sessionId);
      } catch (error) {
        return this.storageFailure(error);
      }
      if (!state) return this.fail("not_found");

      // Idempotência: a mesma ação reenviada devolve o resultado já confirmado.
      const processed = state.processedActions.find((p) => p.actionId === request.actionId);
      if (processed) {
        return { ok: true, replayed: true, state, applied: [], rejected: [] };
      }
      if (state.revision !== request.expectedRevision) {
        return this.fail("conflict", undefined, state);
      }

      const result = await this.runTurn(state, request.action, request.actionId);
      if (!result.ok) return { ...result, state };
      try {
        await this.repository.save(result.state, state.revision);
      } catch (error) {
        if (error instanceof SaveConflictError) {
          const latest = await this.repository.load(request.sessionId).catch(() => null);
          return this.fail("conflict", undefined, latest ?? state);
        }
        return { ...this.storageFailure(error), state };
      }
      return result;
    });
  }

  async loadGame(sessionId: string) {
    return this.repository.load(sessionId);
  }

  async listGames() {
    return this.repository.list();
  }

  async deleteGame(sessionId: string) {
    return this.withLock(sessionId, () => this.repository.delete(sessionId));
  }

  /* -------------------------------------------------------------- */

  private async runTurn(
    state: GameState,
    action: TurnAction,
    actionId: string,
  ): Promise<TurnOutcome> {
    const scenario = this.scenarios.get(state.scenarioId);
    if (!scenario) return this.fail("not_found", "O cenário desta partida não existe mais.");

    try {
      assertActionAllowed(state, action);
    } catch (error) {
      if (error instanceof EngineError) {
        return this.fail(error.code === "concluded" ? "concluded" : "invalid_action", error.message);
      }
      throw error;
    }

    const context = buildNarrativeContext(state, scenario, action);
    let response: NarrativeResponse | null = null;
    let lastCode: TurnErrorCode = "provider_invalid";

    for (let attempt = 1; attempt <= this.maxAttempts && !response; attempt++) {
      const outcome = await this.callProvider(context);
      if (outcome.kind === "ok") {
        const validated = NarrativeResponseSchema.safeParse(outcome.value);
        if (validated.success) {
          response = validated.data;
        } else {
          lastCode = "provider_invalid";
        }
      } else {
        lastCode = outcome.kind === "timeout" ? "provider_timeout" : "provider_error";
        break; // falhas de rede/tempo não são repetidas automaticamente
      }
    }
    if (!response) return this.fail(lastCode);

    try {
      const result = applyTurn(state, scenario, {
        action,
        actionId,
        response,
        now: this.now(),
      });
      return { ok: true, replayed: false, ...result };
    } catch (error) {
      if (error instanceof EngineError) return this.fail("invalid_action", error.message);
      throw error;
    }
  }

  private async callProvider(
    context: ReturnType<typeof buildNarrativeContext>,
  ): Promise<{ kind: "ok"; value: unknown } | { kind: "timeout" } | { kind: "error" }> {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<{ kind: "timeout" }>((resolve) => {
      timer = setTimeout(() => {
        controller.abort();
        resolve({ kind: "timeout" });
      }, this.timeoutMs);
    });
    try {
      return await Promise.race([
        this.provider
          .generate(context, controller.signal)
          .then((value) => ({ kind: "ok" as const, value }))
          .catch(() => ({ kind: "error" as const })),
        timeout,
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  /** Serializa operações por sessão para evitar turnos concorrentes. */
  private async withLock<T>(sessionId: string, task: () => Promise<T>): Promise<T> {
    const previous = this.locks.get(sessionId) ?? Promise.resolve();
    const run = previous.catch(() => undefined).then(task);
    this.locks.set(sessionId, run);
    try {
      return await run;
    } finally {
      if (this.locks.get(sessionId) === run) this.locks.delete(sessionId);
    }
  }

  private storageFailure(error: unknown): { ok: false; code: TurnErrorCode; message: string } {
    if (error instanceof SaveConflictError) return this.fail("conflict");
    return this.fail("storage_error");
  }

  private fail(
    code: TurnErrorCode,
    message?: string,
    state?: GameState,
  ): { ok: false; code: TurnErrorCode; message: string; state?: GameState } {
    return { ok: false, code, message: message ?? MESSAGES[code], ...(state ? { state } : {}) };
  }
}
