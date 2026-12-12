import type { EndingKind } from "@/domain/scenario";

export const ENDING_KIND_LABEL: Record<EndingKind, string> = {
  luminoso: "Final luminoso",
  agridoce: "Final agridoce",
  sombrio: "Final sombrio",
  estranho: "Final estranho",
};

export function trustLabel(value: number): string {
  if (value <= -3) return "Hostilidade";
  if (value < 0) return "Desconfiança";
  if (value === 0) return "Neutralidade";
  if (value <= 2) return "Simpatia";
  if (value <= 4) return "Confiança";
  return "Lealdade";
}

const relative = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });

export function formatRelative(iso: string, now = Date.now()): string {
  const diff = (new Date(iso).getTime() - now) / 1000;
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  for (const [unit, seconds] of units) {
    if (Math.abs(diff) >= seconds) return relative.format(Math.round(diff / seconds), unit);
  }
  return "agora mesmo";
}
