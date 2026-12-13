import { GameStateSchema, SCHEMA_VERSION, type GameState } from "@/domain/schemas";

/** Migração de uma versão N para N+1. */
export type Migration = (raw: Record<string, unknown>) => Record<string, unknown>;

/**
 * Registro de migrações por versão de origem (N → N+1). Ao mudar o formato
 * do GameState, incremente SCHEMA_VERSION e adicione a migração aqui.
 */
export const MIGRATIONS: Readonly<Record<number, Migration>> = {
  /** v1 → v2: sugestões de ação livre passam a ser guardadas no estado. */
  1: (raw) => ({ ...raw, actionHints: [] }),
};

export type MigrationResult =
  | { ok: true; state: GameState; migrated: boolean }
  | { ok: false; reason: "corrupt" | "future_version" | "missing_migration" };

export function migrateSave(
  raw: unknown,
  migrations: Readonly<Record<number, Migration>> = MIGRATIONS,
  currentVersion: number = SCHEMA_VERSION,
): MigrationResult {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, reason: "corrupt" };
  let data = { ...(raw as Record<string, unknown>) };
  let version = typeof data.schemaVersion === "number" ? data.schemaVersion : 0;
  if (version > currentVersion) return { ok: false, reason: "future_version" };

  const migrated = version < currentVersion;
  while (version < currentVersion) {
    const step = migrations[version];
    if (!step) return { ok: false, reason: "missing_migration" };
    data = step(data);
    version += 1;
    data.schemaVersion = version;
  }

  const parsed = GameStateSchema.safeParse(data);
  if (!parsed.success) return { ok: false, reason: "corrupt" };
  return { ok: true, state: parsed.data, migrated };
}
