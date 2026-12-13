import type { Storylet } from "@/domain/scenario";
import { normalize, tokenize, tokenMatches } from "@/domain/text";

export type Intent = "examine" | "talk" | "use" | "move" | "take" | "wait" | "unknown";

const INTENT_VERBS: Record<Exclude<Intent, "unknown">, string[]> = {
  examine: ["examinar", "olhar", "observar", "investigar", "procurar", "analisar", "inspecionar", "ver", "ler", "vasculhar", "estudar"],
  talk: ["falar", "conversar", "perguntar", "chamar", "dizer", "contar", "pedir", "convencer", "acalmar", "confrontar"],
  use: ["usar", "abrir", "acender", "ligar", "consertar", "reparar", "encaixar", "tocar", "mostrar", "entregar"],
  move: ["ir", "seguir", "entrar", "voltar", "subir", "descer", "caminhar", "correr", "sair", "atravessar", "partir", "fugir"],
  take: ["pegar", "apanhar", "guardar", "recolher", "levar"],
  wait: ["esperar", "aguardar", "descansar", "dormir", "ouvir", "escutar"],
};

export function detectIntent(text: string): Intent {
  const tokens = tokenize(text);
  for (const token of tokens) {
    for (const [intent, verbs] of Object.entries(INTENT_VERBS)) {
      if (verbs.some((v) => tokenMatches(token, v))) return intent as Intent;
    }
  }
  return "unknown";
}

/**
 * Associa uma ação livre ao storylet disponível com mais palavras-chave em
 * comum. Exige ao menos uma correspondência; empates ficam com o primeiro
 * (já ordenado por prioridade).
 */
export function matchStorylet(text: string, available: Storylet[]): Storylet | undefined {
  // Texto idêntico a um rótulo (ex.: sugestão copiada) sempre vence.
  const exact = available.find((s) => normalize(s.label) === normalize(text));
  if (exact) return exact;
  const tokens = tokenize(text);
  if (!tokens.length) return undefined;
  let best: { storylet: Storylet; score: number } | undefined;
  for (const storylet of available) {
    const keywords = storylet.keywords.flatMap((k) => normalize(k).split(" "));
    const score = keywords.reduce(
      (sum, keyword) => sum + (tokens.some((t) => tokenMatches(t, keyword)) ? 1 : 0),
      0,
    );
    if (score > 0 && (!best || score > best.score)) best = { storylet, score };
  }
  return best?.storylet;
}
