/** Remove caracteres de controle (mantém quebras de linha) e espaços redundantes. */
export function cleanText(input: string): string {
  return input
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Minúsculas, sem acentos, só letras/números separados por espaço. */
export function normalize(input: string): string {
  return input
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const STOPWORDS = new Set(
  "a o as os um uma uns umas de do da dos das em no na nos nas para pra pro por pelo pela com sem e ou que se me eu voce ele ela isso esse essa este esta aquele aquela ao aos ate mais muito bem entao la ali aqui meu minha seu sua lhe tudo".split(
    " ",
  ),
);

export function tokenize(input: string): string[] {
  return normalize(input)
    .split(" ")
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

/** Correspondência tolerante a flexões simples ("examino" ~ "examinar"). */
export function tokenMatches(token: string, keyword: string): boolean {
  if (token === keyword) return true;
  const size = Math.min(5, Math.min(token.length, keyword.length));
  if (size < 4) return false;
  return token.slice(0, size) === keyword.slice(0, size);
}

/** Hash determinístico (FNV-1a) para variações sem aleatoriedade. */
export function stableHash(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function fillTemplate(text: string, vars: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) => vars[key] ?? match);
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}
