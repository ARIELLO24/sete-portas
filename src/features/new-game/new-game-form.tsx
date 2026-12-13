"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useSyncExternalStore, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { LIMITS, PlayerNameSchema } from "@/domain/schemas";
import { getRuntime, newId } from "@/features/game/runtime";

const noopSubscribe = () => () => undefined;

interface TraitOption {
  id: string;
  label: string;
  description: string;
}

export function NewGameForm({ scenarioId, traits }: { scenarioId: string; traits: TraitOption[] }) {
  const router = useRouter();
  const nameId = useId();
  const errorId = useId();
  const [name, setName] = useState("");
  const [traitId, setTraitId] = useState(traits[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // false no servidor e durante a hidratação: impede envio nativo do formulário
  // (recarregaria a página com ?nome=...) antes de o JavaScript assumir.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = PlayerNameSchema.safeParse(name);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Nome inválido.");
      return;
    }
    setError(null);
    setSubmitting(true);
    const sessionId = newId();
    const result = await getRuntime().service.startGame({ sessionId, scenarioId, playerName: parsed.data, traitId });
    if (!result.ok) {
      setError(result.message);
      setSubmitting(false);
      return;
    }
    router.push(`/jogo/${sessionId}`);
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-8" noValidate>
      <div>
        <label htmlFor={nameId} className="block text-sm font-medium">
          Nome
        </label>
        <input
          id={nameId}
          name="nome"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={LIMITS.playerNameMax}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          placeholder="Ex.: Iara, Caio, Helena"
          className="mt-2 h-12 w-full rounded-md border border-line-strong bg-bg px-4 text-base text-text placeholder:text-faint focus:border-accent focus:outline-none"
        />
        <p className="mt-2 flex justify-between text-xs text-faint">
          <span>Letras, espaços, hífen ou apóstrofo.</span>
          <span aria-hidden>
            {name.length}/{LIMITS.playerNameMax}
          </span>
        </p>
      </div>

      <fieldset>
        <legend className="text-sm font-medium">Ofício</legend>
        <div className="mt-3 space-y-3">
          {traits.map((trait) => (
            <label
              key={trait.id}
              className="flex cursor-pointer gap-4 rounded-md border border-line p-4 transition-colors hover:border-line-strong has-[:checked]:border-accent has-[:checked]:bg-[color-mix(in_oklab,var(--accent)_7%,transparent)] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent"
            >
              <input
                type="radio"
                name="oficio"
                value={trait.id}
                checked={traitId === trait.id}
                onChange={() => setTraitId(trait.id)}
                className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent)] focus-visible:outline-none"
              />
              <span>
                <span className="block font-medium">{trait.label}</span>
                <span className="mt-1 block text-sm leading-relaxed text-muted">{trait.description}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {error && (
        <p id={errorId} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={!hydrated || submitting}>
        {submitting ? "Preparando a história…" : "Começar aventura"}
      </Button>
    </form>
  );
}
