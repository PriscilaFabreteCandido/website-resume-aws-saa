import glossaryData from "@/content/_glossario.json";
import type { Locale } from "@/types/content";

/**
 * Glossário de siglas e termos (content/_glossario.json). Na página do conceito e nos flashcards,
 * a primeira vez que um termo aparece vira um "termo explicado": passar o mouse ou tocar mostra o que é.
 */

export interface GlossaryEntry {
  /** Textos exatos que contam como este termo (diferencia maiúsculas). */
  match: string[];
  /** Nome por extenso, mostrado no topo do balão. */
  name: string;
  pt: string;
  en: string;
}

export const glossary = glossaryData as GlossaryEntry[];

const byMatch = new Map<string, GlossaryEntry>();
for (const entry of glossary) for (const m of entry.match) byMatch.set(m, entry);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

/** Uma regex com todos os termos, os mais longos primeiro, só como palavra inteira. */
const pattern = new RegExp(
  `(?<![\\p{L}\\p{N}_-])(${[...byMatch.keys()].sort((a, b) => b.length - a.length).map(escape).join("|")})(?![\\p{L}\\p{N}_])`,
  "gu",
);

export type GlossarySegment = string | { text: string; entry: GlossaryEntry };

/**
 * Divide um texto em pedaços, marcando cada termo do glossário que ainda não está em `seen`.
 * `seen` guarda os termos já marcados (por `name`), para destacar só a primeira ocorrência.
 */
export function splitGlossary(text: string, seen: Set<string> = new Set()): GlossarySegment[] {
  const out: GlossarySegment[] = [];
  let last = 0;
  pattern.lastIndex = 0;
  for (let m = pattern.exec(text); m; m = pattern.exec(text)) {
    const entry = byMatch.get(m[1]);
    if (!entry || seen.has(entry.name)) continue;
    seen.add(entry.name);
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push({ text: m[1], entry });
    last = m.index + m[1].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function glossaryText(entry: GlossaryEntry, lang: Locale): string {
  return lang === "en" ? entry.en : entry.pt;
}

export function findGlossary(term: string): GlossaryEntry | undefined {
  return byMatch.get(term);
}
