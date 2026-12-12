import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { SaveConflictError, toSummary, type SaveRepository, type SaveSummary } from "@/domain/ports";
import type { GameState } from "@/domain/schemas";
import { migrateSave } from "./migrations";

const DB_NAME = "storyforge";
const DB_VERSION = 1;
const STORE = "saves";

interface StoryforgeDB extends DBSchema {
  saves: {
    key: string;
    value: { sessionId: string; revision: number; updatedAt: string; data: unknown };
  };
}

/**
 * Saves locais versionados no IndexedDB. A gravação confere a revisão
 * dentro da mesma transação (compare-and-swap), evitando que duas abas
 * sobrescrevam turnos uma da outra.
 */
export class IndexedDbSaveRepository implements SaveRepository {
  private dbPromise: Promise<IDBPDatabase<StoryforgeDB>> | null = null;

  private db() {
    if (!this.dbPromise) {
      this.dbPromise = openDB<StoryforgeDB>(DB_NAME, DB_VERSION, {
        upgrade(db) {
          if (!db.objectStoreNames.contains(STORE)) {
            db.createObjectStore(STORE, { keyPath: "sessionId" });
          }
        },
      });
    }
    return this.dbPromise;
  }

  async list(): Promise<SaveSummary[]> {
    const db = await this.db();
    const rows = await db.getAll(STORE);
    return rows
      .map((row) => migrateSave(row.data))
      .filter((r): r is Extract<typeof r, { ok: true }> => r.ok)
      .map((r) => toSummary(r.state))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async load(sessionId: string): Promise<GameState | null> {
    const db = await this.db();
    const row = await db.get(STORE, sessionId);
    if (!row) return null;
    const result = migrateSave(row.data);
    return result.ok ? result.state : null;
  }

  async save(state: GameState, expectedRevision: number): Promise<void> {
    const db = await this.db();
    const tx = db.transaction(STORE, "readwrite");
    const current = await tx.store.get(state.sessionId);
    const currentRevision = current ? current.revision : -1;
    if (currentRevision !== expectedRevision) {
      tx.abort();
      await tx.done.catch(() => undefined);
      throw new SaveConflictError();
    }
    await tx.store.put({
      sessionId: state.sessionId,
      revision: state.revision,
      updatedAt: state.updatedAt,
      data: structuredClone(state),
    });
    await tx.done;
  }

  async delete(sessionId: string): Promise<void> {
    const db = await this.db();
    await db.delete(STORE, sessionId);
  }
}

export function isIndexedDbAvailable(): boolean {
  try {
    return typeof indexedDB !== "undefined" && indexedDB !== null;
  } catch {
    return false;
  }
}
