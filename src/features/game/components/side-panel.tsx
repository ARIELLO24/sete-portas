"use client";

import { useId, useRef, type KeyboardEvent } from "react";
import type { ScenarioDefinition } from "@/domain/scenario";
import type { GameState, JournalEntry } from "@/domain/schemas";
import { trustLabel } from "../labels";

export type PanelTab = "diario" | "pistas" | "objetos" | "pessoas";

export const PANEL_TABS: { id: PanelTab; label: string }[] = [
  { id: "diario", label: "Diário" },
  { id: "pistas", label: "Pistas" },
  { id: "objetos", label: "Objetos" },
  { id: "pessoas", label: "Pessoas" },
];

interface SidePanelProps {
  state: GameState;
  scenario: ScenarioDefinition;
  tab: PanelTab;
  onTabChange: (tab: PanelTab) => void;
  /** Exibe a lista de abas própria (desktop). No celular, as abas ficam na barra inferior. */
  showTabs: boolean;
}

export function SidePanel({ state, scenario, tab, onTabChange, showTabs }: SidePanelProps) {
  const baseId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = PANEL_TABS.findIndex((t) => t.id === tab);
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % PANEL_TABS.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + PANEL_TABS.length) % PANEL_TABS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = PANEL_TABS.length - 1;
    else return;
    event.preventDefault();
    onTabChange(PANEL_TABS[next].id);
    tabRefs.current[next]?.focus();
  }

  return (
    <div>
      {showTabs && (
        <div role="tablist" aria-label="Painel da aventura" className="flex gap-1 border-b border-line" onKeyDown={onKeyDown}>
          {PANEL_TABS.map((t, index) => (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={`${baseId}-tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              aria-controls={`${baseId}-panel`}
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => onTabChange(t.id)}
              className={`-mb-px border-b-2 px-3 py-2.5 text-sm transition-colors ${
                tab === t.id ? "border-accent text-text" : "border-transparent text-muted hover:text-text"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}
      <div
        id={`${baseId}-panel`}
        role={showTabs ? "tabpanel" : "region"}
        aria-labelledby={showTabs ? `${baseId}-tab-${tab}` : undefined}
        aria-label={showTabs ? undefined : PANEL_TABS.find((t) => t.id === tab)?.label}
        className="pt-5"
      >
        {tab === "diario" && <Journal entries={state.journal} />}
        {tab === "pistas" && <CluesAndObjectives state={state} scenario={scenario} />}
        {tab === "objetos" && <Inventory state={state} scenario={scenario} />}
        {tab === "pessoas" && <Characters state={state} scenario={scenario} />}
      </div>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-relaxed text-faint">{children}</p>;
}

const KIND_LABEL: Record<JournalEntry["kind"], string> = {
  clue: "Pista",
  decision: "Decisão",
  item: "Objeto",
  relationship: "Pessoa",
  objective: "Objetivo",
  location: "Local",
  note: "Nota",
};

function Journal({ entries }: { entries: JournalEntry[] }) {
  if (entries.length === 0) {
    return <Empty>O diário registra pistas, decisões, encontros e objetos conforme você avança.</Empty>;
  }
  const byTurn = new Map<number, JournalEntry[]>();
  for (const entry of [...entries].reverse()) {
    byTurn.set(entry.turn, [...(byTurn.get(entry.turn) ?? []), entry]);
  }
  return (
    <ol className="space-y-6">
      {[...byTurn].map(([turn, list]) => (
        <li key={turn}>
          <h3 className="font-mono text-[0.7rem] uppercase tracking-[0.16em] text-faint">Turno {turn}</h3>
          <ul className="mt-2 space-y-2">
            {list.map((entry) => (
              <li key={entry.id} className="text-sm leading-relaxed">
                <span
                  className={`mr-2 font-mono text-[0.7rem] uppercase tracking-wider ${
                    entry.kind === "decision" || entry.kind === "clue" ? "text-accent" : "text-faint"
                  }`}
                >
                  {KIND_LABEL[entry.kind]}
                </span>
                <span className="text-muted">{entry.text}</span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

function CluesAndObjectives({ state, scenario }: { state: GameState; scenario: ScenarioDefinition }) {
  const objectives = scenario.objectives.filter((o) => state.objectives[o.id] !== "hidden");
  const clues = state.discoveredClues
    .map((id) => scenario.clues.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  return (
    <div className="space-y-8">
      <section aria-labelledby="titulo-objetivos">
        <h3 id="titulo-objetivos" className="font-mono text-[0.7rem] uppercase tracking-[0.16em] text-faint">
          Objetivos
        </h3>
        <ul className="mt-3 space-y-2">
          {objectives.map((objective) => {
            const status = state.objectives[objective.id];
            return (
              <li key={objective.id} className="flex gap-3 text-sm">
                <span
                  aria-hidden
                  className={`mt-0.5 w-4 shrink-0 text-center font-mono ${
                    status === "done" ? "text-accent" : status === "failed" ? "text-danger" : "text-faint"
                  }`}
                >
                  {status === "done" ? "✓" : status === "failed" ? "✕" : "○"}
                </span>
                <span className={status === "active" ? "text-text" : "text-muted"}>
                  {objective.title}
                  <span className="sr-only">
                    {status === "done" ? " (concluído)" : status === "failed" ? " (perdido)" : " (em andamento)"}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>
      <section aria-labelledby="titulo-pistas">
        <h3 id="titulo-pistas" className="font-mono text-[0.7rem] uppercase tracking-[0.16em] text-faint">
          Pistas · {clues.length} de {scenario.clues.length}
        </h3>
        {clues.length === 0 ? (
          <div className="mt-3">
            <Empty>Nenhuma pista ainda. Examine lugares, converse e siga rastros.</Empty>
          </div>
        ) : (
          <ul className="mt-3 space-y-4">
            {clues.map((clue) => (
              <li key={clue.id}>
                <p className="text-sm font-medium">{clue.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{clue.description}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Inventory({ state, scenario }: { state: GameState; scenario: ScenarioDefinition }) {
  const items = state.inventory
    .map((id) => scenario.items.find((i) => i.id === id))
    .filter((i): i is NonNullable<typeof i> => Boolean(i));
  if (items.length === 0) return <Empty>Você não carrega nada no momento.</Empty>;
  return (
    <ul className="space-y-4">
      {items.map((item) => (
        <li key={item.id}>
          <p className="text-sm font-medium">{item.name}</p>
          <p className="mt-1 text-sm leading-relaxed text-muted">{item.description}</p>
        </li>
      ))}
    </ul>
  );
}

function Characters({ state, scenario }: { state: GameState; scenario: ScenarioDefinition }) {
  const met = scenario.characters.filter((c) => state.characters[c.id]?.met);
  const unknown = scenario.characters.length - met.length;
  return (
    <div>
      {met.length === 0 ? (
        <Empty>Você ainda não conheceu ninguém. As pessoas que encontrar aparecem aqui, com o nível de confiança.</Empty>
      ) : (
        <ul className="space-y-6">
          {met.map((character) => {
            const trust = state.relationships[character.id] ?? 0;
            return (
              <li key={character.id}>
                <p className="text-sm font-medium">{character.name}</p>
                <p className="text-xs text-faint">{character.role}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{character.description}</p>
                <TrustMeter value={trust} />
              </li>
            );
          })}
        </ul>
      )}
      {unknown > 0 && met.length > 0 && (
        <p className="mt-6 text-xs text-faint">
          {unknown === 1 ? "Há 1 pessoa que você ainda não conheceu." : `Há ${unknown} pessoas que você ainda não conheceu.`}
        </p>
      )}
    </div>
  );
}

export function TrustMeter({ value }: { value: number }) {
  const segments = Array.from({ length: 10 }, (_, i) => i - 5); // -5..4
  return (
    <div className="mt-3">
      <div
        role="img"
        aria-label={`Confiança: ${trustLabel(value)} (${value > 0 ? "+" : ""}${value}, numa escala de −5 a +5)`}
        className="flex gap-0.5"
      >
        {segments.map((segment) => {
          const filled = value > 0 ? segment >= 0 && segment < value : value < 0 ? segment < 0 && segment >= value : false;
          return (
            <span
              key={segment}
              className={`h-1.5 flex-1 rounded-sm ${segment === 0 ? "ml-1" : ""} ${
                filled ? (value > 0 ? "bg-accent" : "bg-danger") : "bg-line"
              }`}
            />
          );
        })}
      </div>
      <p className="mt-1.5 font-mono text-[0.7rem] text-faint" aria-hidden>
        {trustLabel(value)} · {value > 0 ? "+" : ""}
        {value}
      </p>
    </div>
  );
}
