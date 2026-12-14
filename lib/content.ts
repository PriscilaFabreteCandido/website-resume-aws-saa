import "server-only";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import GithubSlugger from "github-slugger";
import type {
  ConceptFrontmatter,
  ConceptSummary,
  Flashcard,
  QuizQuestion,
  Group,
  Heading,
  Locale,
  NavConcept,
  NavTrack,
  SearchItem,
  ThemeOption,
  Track,
} from "@/types/content";
import { locales } from "@/lib/i18n";

/**
 * Camada de conteúdo. Roda só no build (Server Components): lê `content/`,
 * monta o índice e entrega tudo pronto para as páginas estáticas.
 *
 * content/
 *   _tracks.json                     trilhas e grupos (nome, ordem, cor, peso)
 *   <trilha>/<grupo>/<slug>.pt.mdx   um arquivo por conceito e idioma
 *   <trilha>/<grupo>/<slug>.en.mdx
 */

const CONTENT_DIR = path.join(process.cwd(), "content");
const FILE_RE = /^(.+)\.(pt|en)\.mdx$/;

interface RawConcept {
  track: string;
  group: string;
  slug: string;
  files: Partial<Record<Locale, string>>;
}

interface ParsedFile {
  frontmatter: ConceptFrontmatter;
  body: string;
}

let tracksCache: Track[] | null = null;
let rawCache: RawConcept[] | null = null;
const parsedCache = new Map<string, ParsedFile>();

function titleFromSlug(slug: string): string {
  return slug.replace(/[-_]+/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

/** Trilhas declaradas em `_tracks.json` + pastas extras encontradas em disco. */
export function getTracks(): Track[] {
  if (tracksCache) return tracksCache;
  const declared = JSON.parse(
    fs.readFileSync(path.join(CONTENT_DIR, "_tracks.json"), "utf8"),
  ) as Track[];

  const tracks = declared.map((t) => ({ ...t, groups: [...t.groups] }));
  const dirs = fs
    .readdirSync(CONTENT_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith("_") && !d.name.startsWith("."));

  for (const dir of dirs) {
    let track = tracks.find((t) => t.slug === dir.name);
    if (!track) {
      const name = titleFromSlug(dir.name);
      track = {
        slug: dir.name,
        order: 100 + tracks.length,
        kind: "base",
        tone: "lilac",
        name: { pt: name, en: name },
        description: { pt: "", en: "" },
        groups: [],
      };
      tracks.push(track);
    }
    const groupDirs = fs
      .readdirSync(path.join(CONTENT_DIR, dir.name), { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith("_") && !d.name.startsWith("."));
    for (const g of groupDirs) {
      if (!track.groups.some((x) => x.slug === g.name)) {
        const name = titleFromSlug(g.name);
        const extra: Group = {
          slug: g.name,
          order: 100 + track.groups.length,
          tone: track.tone,
          name: { pt: name, en: name },
        };
        track.groups.push(extra);
      }
    }
  }

  for (const t of tracks) t.groups.sort((a, b) => a.order - b.order);
  tracksCache = tracks.sort((a, b) => a.order - b.order);
  return tracksCache;
}

function getRawConcepts(): RawConcept[] {
  if (rawCache) return rawCache;
  const list: RawConcept[] = [];
  for (const track of getTracks()) {
    for (const group of track.groups) {
      const dir = path.join(CONTENT_DIR, track.slug, group.slug);
      if (!fs.existsSync(dir)) continue;
      for (const file of fs.readdirSync(dir)) {
        const m = FILE_RE.exec(file);
        if (!m) continue;
        const [, slug, lang] = m;
        let item = list.find((c) => c.track === track.slug && c.group === group.slug && c.slug === slug);
        if (!item) {
          item = { track: track.slug, group: group.slug, slug, files: {} };
          list.push(item);
        }
        item.files[lang as Locale] = path.join(dir, file);
      }
    }
  }
  rawCache = list;
  return list;
}

function toIsoDate(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "string") return value.slice(0, 10);
  return "";
}

/** Lê `quiz:` do frontmatter. `answer` vem como letra (A, B, C…) e vira índice. */
function parseQuiz(raw: unknown): QuizQuestion[] {
  if (!Array.isArray(raw)) return [];
  const out: QuizQuestion[] = [];
  for (const q of raw as Record<string, unknown>[]) {
    if (!q || !q.id || !q.question || !Array.isArray(q.options)) continue;
    const options = (q.options as unknown[]).map((o) =>
      typeof o === "string" ? { text: o } : { text: String((o as Record<string, unknown>).text ?? ""), why: (o as Record<string, unknown>).why ? String((o as Record<string, unknown>).why) : undefined },
    );
    const answer = String(q.answer ?? "").trim().toUpperCase().charCodeAt(0) - 65;
    if (answer < 0 || answer >= options.length) throw new Error(`Questão ${String(q.id)}: answer inválido`);
    out.push({ id: String(q.id), question: String(q.question), options, answer });
  }
  return out;
}

function parseFile(file: string): ParsedFile {
  const cached = parsedCache.get(file);
  if (cached) return cached;
  const { data, content } = matter(fs.readFileSync(file, "utf8"));
  const fm: ConceptFrontmatter = {
    title: String(data.title ?? path.basename(file)),
    domain: data.domain ? String(data.domain) : undefined,
    order: Number(data.order ?? 999),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    relatedServices: Array.isArray(data.relatedServices) ? data.relatedServices.map(String) : [],
    status: data.status === "revisado" ? "revisado" : "estudando",
    updatedAt: toIsoDate(data.updatedAt),
    example: data.example === true,
    topic: typeof data.topic === "string" && data.topic.trim() ? data.topic.trim() : undefined,
    // Só links https: nada de javascript: ou caminhos relativos vindos do conteúdo.
    references: Array.isArray(data.references)
      ? data.references
          .filter((r: Record<string, unknown>) => r && typeof r.url === "string" && r.url.startsWith("https://") && r.title)
          .map((r: Record<string, unknown>) => ({ title: String(r.title), url: String(r.url) }))
      : [],
    flashcards: Array.isArray(data.flashcards)
      ? data.flashcards
          .filter((c: Record<string, unknown>) => c && c.id && c.front && c.back)
          .map((c: Record<string, unknown>) => ({
            id: String(c.id),
            front: String(c.front),
            back: String(c.back),
            why: c.why ? String(c.why) : undefined,
            code: c.code ? String(c.code).replace(/\s+$/, "") : undefined,
          }))
      : [],
  };
  fm.quiz = parseQuiz(data.quiz);
  const parsed = { frontmatter: fm, body: content };
  parsedCache.set(file, parsed);
  return parsed;
}

function pickFile(raw: RawConcept, locale: Locale): { file: string; locale: Locale } | null {
  const own = raw.files[locale];
  if (own) return { file: own, locale };
  for (const other of locales) {
    const f = raw.files[other];
    if (f) return { file: f, locale: other };
  }
  return null;
}

/** Títulos `##` do corpo, com o mesmo id que o rehype-slug gera. */
function extractHeadings(body: string): Heading[] {
  const slugger = new GithubSlugger();
  const headings: Heading[] = [];
  let inFence = false;
  for (const line of body.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    if (inFence) continue;
    const m = /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (m) {
      const text = m[1].replace(/[*_`]/g, "");
      headings.push({ id: slugger.slug(text), text });
    }
  }
  return headings;
}

function readingMinutes(body: string): number {
  const text = body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#>*_`|\-]/g, " ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

function summarize(raw: RawConcept, locale: Locale): ConceptSummary | null {
  const picked = pickFile(raw, locale);
  if (!picked) return null;
  const { frontmatter: fm, body } = parseFile(picked.file);
  return {
    key: `${raw.track}/${raw.group}/${raw.slug}`,
    track: raw.track,
    group: raw.group,
    slug: raw.slug,
    title: fm.title,
    order: fm.order,
    tags: fm.tags,
    status: fm.status,
    updatedAt: fm.updatedAt,
    path: `/${raw.track}/${raw.group}/${raw.slug}/`,
    locale: picked.locale,
    isFallback: picked.locale !== locale,
    example: fm.example === true,
    topic: fm.topic,
    domain: fm.domain,
    readingMinutes: readingMinutes(body),
    cardCount: fm.flashcards?.length ?? 0,
  };
}

/** Todos os conceitos, na ordem: trilha → grupo → `order` → título. */
export function getConcepts(locale: Locale): ConceptSummary[] {
  const tracks = getTracks();
  const rank = (c: ConceptSummary) => {
    const t = tracks.findIndex((x) => x.slug === c.track);
    const g = tracks[t]?.groups.findIndex((x) => x.slug === c.group) ?? 0;
    return [t, g, c.order];
  };
  return getRawConcepts()
    .map((r) => summarize(r, locale))
    .filter((c): c is ConceptSummary => c !== null)
    .sort((a, b) => {
      const ra = rank(a);
      const rb = rank(b);
      for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return ra[i] - rb[i];
      return a.title.localeCompare(b.title);
    });
}

export function getTrack(slug: string): Track | undefined {
  return getTracks().find((t) => t.slug === slug);
}

export function getGroup(trackSlug: string, groupSlug: string): Group | undefined {
  return getTrack(trackSlug)?.groups.find((g) => g.slug === groupSlug);
}

/** Domínio oficial da prova (Segurança, Resiliência...) a partir do slug do campo `domain` de um conceito. */
export function getDomain(trackSlug: string, domainSlug: string | undefined): Group | undefined {
  if (!domainSlug) return undefined;
  return getTrack(trackSlug)?.domains?.find((d) => d.slug === domainSlug);
}

export interface ConceptPage {
  summary: ConceptSummary;
  frontmatter: ConceptFrontmatter;
  body: string;
  headings: Heading[];
  prev?: ConceptSummary;
  next?: ConceptSummary;
  related: { label: string; path?: string }[];
}

export function getConcept(locale: Locale, track: string, group: string, slug: string): ConceptPage | null {
  const raw = getRawConcepts().find((r) => r.track === track && r.group === group && r.slug === slug);
  if (!raw) return null;
  const picked = pickFile(raw, locale);
  const summary = summarize(raw, locale);
  if (!picked || !summary) return null;
  const { frontmatter, body } = parseFile(picked.file);

  const all = getConcepts(locale);
  const sameTrack = all.filter((c) => c.track === track);
  const i = sameTrack.findIndex((c) => c.key === summary.key);

  const related = frontmatter.relatedServices.map((ref) => {
    const hit = all.find((c) => c.slug === ref || c.key === ref);
    return hit ? { label: hit.title, path: hit.path } : { label: ref };
  });

  return {
    summary,
    frontmatter,
    body,
    headings: extractHeadings(body),
    prev: i > 0 ? sameTrack[i - 1] : undefined,
    next: i >= 0 && i < sameTrack.length - 1 ? sameTrack[i + 1] : undefined,
    related,
  };
}

export function getFlashcards(locale: Locale): Flashcard[] {
  const cards: Flashcard[] = [];
  for (const raw of getRawConcepts()) {
    const picked = pickFile(raw, locale);
    if (!picked) continue;
    const { frontmatter } = parseFile(picked.file);
    const conceptKey = `${raw.track}/${raw.group}/${raw.slug}`;
    for (const c of frontmatter.flashcards ?? []) {
      cards.push({
        ...c,
        key: `${conceptKey}#${c.id}`,
        conceptKey,
        conceptTitle: frontmatter.title,
        conceptPath: `/${raw.track}/${raw.group}/${raw.slug}/`,
        track: raw.track,
        group: raw.group,
        tags: frontmatter.tags,
        topic: frontmatter.topic,
      });
    }
  }
  return cards;
}

/**
 * Temas do filtro de flashcards, na mesma ordem do menu "Temas abordados":
 * trilha (título da seção) › grupo › tópicos do grupo. Só entram grupos com cards.
 * Valores: `g|<trilha>/<grupo>` e `t|<trilha>/<grupo>|<tópico>`.
 */
export function getFlashcardThemes(locale: Locale): ThemeOption[] {
  const withCards = getConcepts(locale).filter((c) => c.cardCount > 0);
  return getTracks().flatMap((t) =>
    t.groups.flatMap((g): ThemeOption[] => {
      const list = withCards.filter((c) => c.track === t.slug && c.group === g.slug);
      if (list.length === 0) return [];
      const gv = `${t.slug}/${g.slug}`;
      const section = t.name[locale];
      const topics = groupByTopic(list)
        .map((s) => s.topic)
        .filter((x): x is string => Boolean(x));
      return [
        { value: `g|${gv}`, label: g.name[locale], section, depth: 0 },
        ...topics.map((tp) => ({ value: `t|${gv}|${tp}`, label: tp, section, depth: 1 as const })),
      ];
    }),
  );
}

/**
 * Separa os conceitos de um grupo em seções por tópico, na ordem em que cada tópico
 * aparece pela primeira vez (os conceitos já vêm ordenados por `order`).
 */
export function groupByTopic<T extends { topic?: string }>(concepts: T[]): { topic: string | null; concepts: T[] }[] {
  const sections: { topic: string | null; concepts: T[] }[] = [];
  for (const c of concepts) {
    const topic = c.topic ?? null;
    let section = sections.find((s) => s.topic === topic);
    if (!section) {
      section = { topic, concepts: [] };
      sections.push(section);
    }
    section.concepts.push(c);
  }
  return sections;
}

function navGroupConcepts(list: ConceptSummary[]) {
  const toNav = (c: ConceptSummary): NavConcept => ({ key: c.key, title: c.title, path: c.path, example: c.example });
  return {
    concepts: list.map(toNav),
    sections: groupByTopic(list).map((s) => ({ topic: s.topic, concepts: s.concepts.map(toNav) })),
  };
}

export function getNavTree(locale: Locale): NavTrack[] {
  const concepts = getConcepts(locale);
  return getTracks().map((t) => ({
    slug: t.slug,
    name: t.name[locale],
    tone: t.tone,
    groups: t.groups.map((g) => ({
      slug: g.slug,
      name: g.name[locale],
      tone: g.tone,
      ...navGroupConcepts(concepts.filter((c) => c.track === t.slug && c.group === g.slug)),
    })),
  }));
}

export function getSearchIndex(locale: Locale): SearchItem[] {
  const tracks = getTracks();
  return getConcepts(locale).map((c) => {
    const t = tracks.find((x) => x.slug === c.track);
    const g = t?.groups.find((x) => x.slug === c.group);
    return {
      title: c.title,
      tags: c.tags,
      path: c.path,
      where: [t?.name[locale], g?.name[locale], c.topic].filter(Boolean).join(" · "),
    };
  });
}

/** Parâmetros para `generateStaticParams` de cada nível de rota. */
export function trackParams() {
  return getTracks().map((t) => ({ track: t.slug }));
}

export function groupParams() {
  return getTracks().flatMap((t) => t.groups.map((g) => ({ track: t.slug, group: g.slug })));
}

export function conceptParams() {
  return getRawConcepts().map((r) => ({ track: r.track, group: r.group, concept: r.slug }));
}
