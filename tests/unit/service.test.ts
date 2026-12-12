import { describe, expect, it, vi } from "vitest";
import type { NarrativeContext } from "@/domain/context";
import type { NarrativeProvider } from "@/domain/ports";
import { MockNarrativeProvider, narrate } from "@/narrative/mock/mock-provider";
import { scenarioRegistry } from "@/scenarios";
import { makeService, nextId } from "./helpers";

async function started(service: ReturnType<typeof makeService>["service"], scenarioId = "nevoeiro") {
  const sessionId = nextId("sessao");
  const result = await service.startGame({ sessionId, scenarioId, playerName: "Ana", traitId: scenarioRegistry.get(scenarioId)!.traits[0].id });
  if (!result.ok) throw new Error(result.message);
  return result.state;
}

/** Provedor que delega ao mock, mas permite sabotar respostas. */
class ScriptedProvider implements NarrativeProvider {
  readonly id = "scripted";
  readonly label = "Teste";
  readonly isDemo = true;
  calls = 0;
  constructor(private readonly behaviour: (call: number, context: NarrativeContext, signal: AbortSignal) => Promise<unknown>) {}
  generate(context: NarrativeContext, signal: AbortSignal) {
    this.calls += 1;
    return this.behaviour(this.calls, context, signal);
  }
}

const realNarration = (context: NarrativeContext) => narrate(scenarioRegistry.get(context.scenario.id)!, context);

describe("GameService", () => {
  it("cria, salva e recarrega uma partida", async () => {
    const { service } = makeService();
    const state = await started(service);
    expect(state.revision).toBe(1);
    expect(state.pendingChoices.length).toBeGreaterThanOrEqual(2);
    const loaded = await service.loadGame(state.sessionId);
    expect(loaded).toEqual(state);
    expect((await service.listGames()).map((s) => s.sessionId)).toEqual([state.sessionId]);
  });

  it("rejeita nome inválido sem criar save", async () => {
    const { service } = makeService();
    const result = await service.startGame({ sessionId: nextId("sessao"), scenarioId: "nevoeiro", playerName: "<img>", traitId: "medicina" });
    expect(result.ok).toBe(false);
    expect(await service.listGames()).toEqual([]);
  });

  it("é idempotente: a mesma ação reenviada não gera turno duplicado", async () => {
    const { service } = makeService();
    const state = await started(service);
    const request = {
      sessionId: state.sessionId,
      actionId: nextId(),
      expectedRevision: state.revision,
      action: { type: "choice" as const, choiceId: state.pendingChoices[0].id },
    };
    const first = await service.playTurn(request);
    const second = await service.playTurn(request);
    expect(first.ok && second.ok).toBe(true);
    if (!first.ok || !second.ok) return;
    expect(second.replayed).toBe(true);
    expect(second.state.revision).toBe(first.state.revision);
    expect(second.state.turn).toBe(1);
  });

  it("detecta revisão desatualizada (conflito) sem alterar o estado", async () => {
    const { service } = makeService();
    const state = await started(service);
    const result = await service.playTurn({
      sessionId: state.sessionId,
      actionId: nextId(),
      expectedRevision: state.revision + 5,
      action: { type: "free", text: "olhar ao redor" },
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("conflict");
    expect(await service.loadGame(state.sessionId)).toEqual(state);
  });

  it("serializa turnos concorrentes: só um é aplicado", async () => {
    const { service } = makeService(new MockNarrativeProvider(scenarioRegistry, { latencyMs: 20 }));
    const state = await started(service);
    const make = () => ({
      sessionId: state.sessionId,
      actionId: nextId(),
      expectedRevision: state.revision,
      action: { type: "free" as const, text: "esperar" },
    });
    const [a, b] = await Promise.all([service.playTurn(make()), service.playTurn(make())]);
    expect([a.ok, b.ok].sort()).toEqual([false, true]);
    const failed = a.ok ? b : a;
    if (!failed.ok) expect(failed.code).toBe("conflict");
    expect((await service.loadGame(state.sessionId))?.turn).toBe(1);
  });

  it("resposta inválida do narrador: tenta de novo uma vez e não altera o estado", async () => {
    const provider = new ScriptedProvider(async () => ({ narrative: "<b>sem formato</b>" }));
    const { service: setup, repository } = makeService();
    const state = await started(setup);
    const { service } = makeService(provider, { repository });
    const result = await service.playTurn({
      sessionId: state.sessionId,
      actionId: nextId(),
      expectedRevision: state.revision,
      action: { type: "free", text: "olhar" },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("provider_invalid");
    expect(provider.calls).toBe(2);
    expect(await service.loadGame(state.sessionId)).toEqual(state);
  });

  it("recupera se a segunda tentativa vier válida", async () => {
    const provider = new ScriptedProvider(async (call, context) => (call === 1 ? { lixo: true } : realNarration(context)));
    const { service } = makeService(provider);
    const state = await started(service);
    const result = await service.playTurn({
      sessionId: state.sessionId,
      actionId: nextId(),
      expectedRevision: state.revision,
      action: { type: "free", text: "olhar" },
    });
    expect(result.ok).toBe(true);
    expect(provider.calls).toBe(3); // 1 abertura + 2 tentativas
  });

  it("timeout: falha sem repetir automaticamente e sem alterar o estado", async () => {
    vi.useFakeTimers();
    try {
      let aborted = false;
      const provider = new ScriptedProvider(async (call, context, signal) => {
        if (call === 1) return realNarration(context);
        signal.addEventListener("abort", () => (aborted = true));
        return new Promise(() => undefined); // nunca responde
      });
      const { service } = makeService(provider, { timeoutMs: 1000 });
      const state = await started(service);
      const pending = service.playTurn({
        sessionId: state.sessionId,
        actionId: nextId(),
        expectedRevision: state.revision,
        action: { type: "free", text: "olhar" },
      });
      await vi.advanceTimersByTimeAsync(1001);
      const result = await pending;
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.code).toBe("provider_timeout");
      expect(provider.calls).toBe(2);
      expect(aborted).toBe(true);
      expect(await service.loadGame(state.sessionId)).toEqual(state);
    } finally {
      vi.useRealTimers();
    }
  });

  it("erro do provedor é reportado como indisponibilidade", async () => {
    const provider = new ScriptedProvider(async (call, context) => {
      if (call === 1) return realNarration(context);
      throw new Error("rede caiu");
    });
    const { service } = makeService(provider);
    const state = await started(service);
    const result = await service.playTurn({
      sessionId: state.sessionId,
      actionId: nextId(),
      expectedRevision: state.revision,
      action: { type: "free", text: "olhar" },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("provider_error");
  });

  it("eventos inválidos propostos pelo narrador são descartados, não aplicados", async () => {
    const provider = new ScriptedProvider(async (call, context) => {
      const base = realNarration(context);
      if (call === 1) return base;
      return {
        ...base,
        proposedEvents: [
          { type: "add_item", itemId: "lanterna" },
          { type: "add_item", itemId: "tesouro_inventado" },
          { type: "set_flag", flagId: "acendeu_farol" },
          { type: "change_location", locationId: "farol_topo" },
        ],
        endingProposal: { endingId: "recua" },
      };
    });
    const { service } = makeService(provider);
    const state = await started(service);
    const result = await service.playTurn({
      sessionId: state.sessionId,
      actionId: nextId(),
      expectedRevision: state.revision,
      action: { type: "free", text: "olhar" },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rejected.map((r) => r.reason)).toEqual(["objeto duplicado", "objeto inexistente", "acesso bloqueado"]);
    expect(result.state.inventory.filter((i) => i === "lanterna")).toHaveLength(1);
    expect(result.state.location).toBe("cais");
    expect(result.state.ending).toBeNull(); // final rejeitado: conclusão prematura
  });

  it("isola sessões: uma partida não afeta a outra", async () => {
    const { service } = makeService();
    const a = await started(service, "nevoeiro");
    const b = await started(service, "meridiana");
    await service.playTurn({
      sessionId: a.sessionId,
      actionId: nextId(),
      expectedRevision: a.revision,
      action: { type: "choice", choiceId: a.pendingChoices[0].id },
    });
    expect(await service.loadGame(b.sessionId)).toEqual(b);
    const wrongChoice = await service.playTurn({
      sessionId: b.sessionId,
      actionId: nextId(),
      expectedRevision: b.revision,
      action: { type: "choice", choiceId: a.pendingChoices[0].id },
    });
    expect(wrongChoice.ok).toBe(false);
  });

  it("apaga partidas", async () => {
    const { service } = makeService();
    const state = await started(service);
    await service.deleteGame(state.sessionId);
    expect(await service.loadGame(state.sessionId)).toBeNull();
    const result = await service.playTurn({
      sessionId: state.sessionId,
      actionId: nextId(),
      expectedRevision: state.revision,
      action: { type: "free", text: "olhar" },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("not_found");
  });

  it("rejeita requisição malformada", async () => {
    const { service } = makeService();
    const result = await service.playTurn({ sessionId: "x", action: { type: "hack" } });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("invalid_request");
  });
});
