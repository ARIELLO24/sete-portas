"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { GameState, PlayerAction } from "@/domain/schemas";
import { recordEnding } from "./endings-store";
import { getRuntime, newId } from "./runtime";

export type GameStatus = "loading" | "ready" | "thinking" | "missing";

export interface GameError {
  message: string;
  retryable: boolean;
}

/** Estado e ações de uma partida no cliente. */
export function useGame(sessionId: string) {
  const [state, setState] = useState<GameState | null>(null);
  const [status, setStatus] = useState<GameStatus>("loading");
  const [error, setError] = useState<GameError | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const pending = useRef<{ actionId: string; action: PlayerAction } | null>(null);

  useEffect(() => {
    let cancelled = false;
    getRuntime()
      .service.loadGame(sessionId)
      .then((loaded) => {
        if (cancelled) return;
        setState(loaded);
        setStatus(loaded ? "ready" : "missing");
        if (loaded) setSavedAt(loaded.updatedAt);
      })
      .catch(() => {
        if (cancelled) return;
        setStatus("missing");
        setError({ message: "Não foi possível ler os saves deste navegador.", retryable: false });
      });
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const send = useCallback(
    async (action: PlayerAction, actionId: string) => {
      if (!state) return false;
      pending.current = { actionId, action };
      setStatus("thinking");
      setError(null);
      const result = await getRuntime().service.playTurn({
        sessionId: state.sessionId,
        actionId,
        expectedRevision: state.revision,
        action,
      });
      if (result.ok) {
        pending.current = null;
        setState(result.state);
        setSavedAt(result.state.updatedAt);
        if (result.state.ending) recordEnding(result.state.scenarioId, result.state.ending.endingId);
        setStatus("ready");
        return true;
      }
      if (result.state) setState(result.state);
      const retryable = ["provider_timeout", "provider_invalid", "provider_error", "storage_error"].includes(result.code);
      if (!retryable) pending.current = null;
      setError({ message: result.message, retryable });
      setStatus("ready");
      return false;
    },
    [state],
  );

  const play = useCallback((action: PlayerAction) => send(action, newId()), [send]);

  /** Reenvia a mesma ação com o mesmo ID: o serviço garante que não haverá turno duplicado. */
  const retry = useCallback(() => {
    if (!pending.current) return Promise.resolve(false);
    return send(pending.current.action, pending.current.actionId);
  }, [send]);

  const dismissError = useCallback(() => setError(null), []);

  return { state, status, error, savedAt, play, retry, dismissError };
}
