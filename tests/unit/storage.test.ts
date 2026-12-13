import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { SaveConflictError } from "@/domain/ports";
import { IndexedDbSaveRepository } from "@/lib/storage/indexeddb-repository";
import { MemorySaveRepository } from "@/lib/storage/memory-repository";
import { MIGRATIONS, migrateSave } from "@/lib/storage/migrations";
import { nevoeiro } from "@/scenarios/nevoeiro";
import { startPure } from "./helpers";

describe("migração de saves", () => {
  it("aceita um save válido da versão atual", () => {
    const state = startPure(nevoeiro);
    const result = migrateSave(JSON.parse(JSON.stringify(state)));
    expect(result).toEqual({ ok: true, state, migrated: false });
  });

  it("rejeita dados corrompidos", () => {
    expect(migrateSave(null)).toEqual({ ok: false, reason: "corrupt" });
    expect(migrateSave([1, 2])).toEqual({ ok: false, reason: "corrupt" });
    const state = startPure(nevoeiro);
    expect(migrateSave({ ...state, inventory: "tudo" })).toEqual({ ok: false, reason: "corrupt" });
  });

  it("rejeita saves de versão futura", () => {
    const state = startPure(nevoeiro);
    expect(migrateSave({ ...state, schemaVersion: 99 })).toEqual({ ok: false, reason: "future_version" });
  });

  it("aplica migrações em cadeia até a versão atual", () => {
    const state = startPure(nevoeiro);
    // Simula um formato antigo (v0) em que o inventário se chamava "items".
    const inventory = state.inventory;
    const legacy: Record<string, unknown> = { ...state, items: inventory };
    delete legacy.inventory;
    delete legacy.schemaVersion;
    const result = migrateSave(legacy, {
      ...MIGRATIONS,
      0: (raw) => {
        const { items, ...others } = raw as { items: string[] };
        return { ...others, inventory: items };
      },
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.migrated).toBe(true);
      expect(result.state.inventory).toEqual(inventory);
    }
  });

  it("migra um save real da versão 1 (sem sugestões de ação) para a atual", () => {
    const state = startPure(nevoeiro);
    const v1: Record<string, unknown> = { ...JSON.parse(JSON.stringify(state)), schemaVersion: 1 };
    delete v1.actionHints;
    const result = migrateSave(v1);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.migrated).toBe(true);
      expect(result.state.actionHints).toEqual([]);
      expect(result.state.discoveredClues).toEqual(state.discoveredClues);
    }
  });

  it("falha de forma explícita se faltar uma migração", () => {
    const state = startPure(nevoeiro);
    expect(migrateSave({ ...state, schemaVersion: 0 })).toEqual({ ok: false, reason: "missing_migration" });
  });
});

describe.each([
  ["memória", () => new MemorySaveRepository()],
  ["IndexedDB", () => new IndexedDbSaveRepository()],
])("repositório (%s)", (_label, create) => {
  it("salva, lista, carrega e apaga", async () => {
    const repo = create();
    const state = startPure(nevoeiro);
    await repo.save(state, -1);
    expect(await repo.load(state.sessionId)).toEqual(state);
    expect((await repo.list()).some((s) => s.sessionId === state.sessionId)).toBe(true);
    await repo.delete(state.sessionId);
    expect(await repo.load(state.sessionId)).toBeNull();
  });

  it("aplica controle otimista de revisão", async () => {
    const repo = create();
    const state = startPure(nevoeiro);
    await repo.save(state, -1);
    await expect(repo.save(state, -1)).rejects.toBeInstanceOf(SaveConflictError);
    const next = { ...state, revision: state.revision + 1 };
    await repo.save(next, state.revision);
    await expect(repo.save({ ...next, revision: next.revision + 1 }, state.revision)).rejects.toBeInstanceOf(
      SaveConflictError,
    );
    expect((await repo.load(state.sessionId))?.revision).toBe(next.revision);
  });
});

describe("repositório em memória", () => {
  it("ignora save corrompido ao listar e carregar", async () => {
    const repo = new MemorySaveRepository();
    repo.putRaw("sessao-quebrada", JSON.stringify({ hello: "world" }));
    expect(await repo.load("sessao-quebrada")).toBeNull();
    expect(await repo.list()).toEqual([]);
  });
});
