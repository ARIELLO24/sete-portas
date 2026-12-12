import { SaveConflictError, toSummary, type SaveRepository, type SaveSummary } from "@/domain/ports";
import type { GameState } from "@/domain/schemas";
import { migrateSave } from "./migrations";

/** Repositório em memória: usado em testes e quando o IndexedDB não está disponível. */
export class MemorySaveRepository implements SaveRepository {
  private readonly store = new Map<string, string>();

  async list(): Promise<SaveSummary[]> {
    const states = await Promise.all([...this.store.keys()].map((id) => this.load(id)));
    return states
      .filter((s): s is GameState => s !== null)
      .map(toSummary)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async load(sessionId: string): Promise<GameState | null> {
    const raw = this.store.get(sessionId);
    if (!raw) return null;
    const result = migrateSave(JSON.parse(raw));
    return result.ok ? result.state : null;
  }

  async save(state: GameState, expectedRevision: number): Promise<void> {
    const current = this.store.get(state.sessionId);
    const currentRevision = current ? (JSON.parse(current) as GameState).revision : -1;
    if (currentRevision !== expectedRevision) throw new SaveConflictError();
    this.store.set(state.sessionId, JSON.stringify(state));
  }

  async delete(sessionId: string): Promise<void> {
    this.store.delete(sessionId);
  }

  /** Apenas para testes: grava dados brutos (ex.: save corrompido). */
  putRaw(sessionId: string, raw: string) {
    this.store.set(sessionId, raw);
  }
}
