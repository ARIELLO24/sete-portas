"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { LIMITS, PlayerActionSchema, type Choice, type PlayerAction } from "@/domain/schemas";
import type { GameError } from "../use-game";

interface TurnControlsProps {
  choices: Choice[];
  thinking: boolean;
  error: GameError | null;
  onPlay: (action: PlayerAction) => Promise<boolean>;
  onRetry: () => void;
  onDismissError: () => void;
}

export function TurnControls({ choices, thinking, error, onPlay, onRetry, onDismissError }: TurnControlsProps) {
  const inputId = useId();
  const hintId = useId();
  const [text, setText] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);

  // Atalhos 1–4 para as escolhas, fora de campos de texto.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (thinking || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.closest("input, textarea, [contenteditable]") || target.closest("dialog"))) return;
      const index = Number(event.key) - 1;
      if (Number.isInteger(index) && index >= 0 && index < choices.length) {
        event.preventDefault();
        void onPlay({ type: "choice", choiceId: choices[index].id });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choices, thinking, onPlay]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = PlayerActionSchema.safeParse({ type: "free", text });
    if (!parsed.success) {
      setInputError(parsed.error.issues[0]?.message ?? "Ação inválida.");
      return;
    }
    setInputError(null);
    const ok = await onPlay(parsed.data);
    if (ok) setText("");
  }

  return (
    <section aria-label="Sua vez" className="mt-12 border-t border-line pt-8">
      {error && (
        <div role="alert" className="mb-6 rounded-md border border-[color-mix(in_oklab,var(--danger)_40%,transparent)] bg-[color-mix(in_oklab,var(--danger)_8%,transparent)] p-4">
          <p className="text-sm text-text">{error.message}</p>
          <div className="mt-3 flex gap-2">
            {error.retryable && (
              <Button size="sm" variant="secondary" onClick={onRetry} disabled={thinking}>
                Tentar novamente
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={onDismissError}>
              Fechar
            </Button>
          </div>
        </div>
      )}

      <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-faint">O que você faz?</h2>
      <ol className="mt-4 space-y-2" aria-busy={thinking}>
        {choices.map((choice, index) => (
          <li key={choice.id}>
            <button
              type="button"
              disabled={thinking}
              onClick={() => onPlay({ type: "choice", choiceId: choice.id })}
              className="group flex w-full items-start gap-4 rounded-md border border-line bg-surface/60 px-4 py-3.5 text-left transition-colors duration-200 hover:border-accent hover:bg-surface disabled:cursor-wait disabled:opacity-60"
            >
              <kbd className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded border border-line-strong font-mono text-xs text-muted transition-colors group-hover:border-accent group-hover:text-accent">
                {index + 1}
              </kbd>
              <span className="leading-snug">{choice.label}</span>
            </button>
          </li>
        ))}
      </ol>

      <form onSubmit={onSubmit} className="mt-6" noValidate>
        <label htmlFor={inputId} className="sr-only">
          Descreva a sua própria ação
        </label>
        <div className="flex gap-2">
          <input
            id={inputId}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={LIMITS.freeTextMax}
            disabled={thinking}
            autoComplete="off"
            placeholder="Ou descreva a sua própria ação…"
            aria-describedby={hintId}
            aria-invalid={inputError ? true : undefined}
            className="h-12 min-w-0 flex-1 rounded-md border border-line-strong bg-bg px-4 text-base placeholder:text-faint focus:border-accent focus:outline-none disabled:opacity-60"
          />
          <Button type="submit" size="lg" variant="secondary" disabled={thinking || text.trim().length === 0}>
            Agir
          </Button>
        </div>
        <p id={hintId} className="mt-2 flex justify-between gap-4 text-xs text-faint">
          <span className={inputError ? "text-danger" : undefined}>
            {inputError ?? "Ex.: “examinar a porta”, “perguntar sobre o farol”. Atalhos: teclas 1 a 3."}
          </span>
          <span aria-hidden>
            {text.length}/{LIMITS.freeTextMax}
          </span>
        </p>
      </form>

      <div className="mt-6 h-6" aria-live="polite">
        {thinking && (
          <p className="flex items-center gap-2 text-sm text-muted">
            <span className="flex gap-1" aria-hidden>
              <span className="thinking-dot h-1.5 w-1.5 rounded-full bg-accent" />
              <span className="thinking-dot h-1.5 w-1.5 rounded-full bg-accent" />
              <span className="thinking-dot h-1.5 w-1.5 rounded-full bg-accent" />
            </span>
            O narrador está escrevendo…
          </p>
        )}
      </div>
    </section>
  );
}
