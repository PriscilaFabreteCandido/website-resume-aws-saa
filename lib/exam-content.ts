import "server-only";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { getConcepts, getTrack } from "@/lib/content";
import { href } from "@/lib/i18n";
import type { Exam, ExamDomain, ExamOption, ExamQuestion, Locale } from "@/types/content";

/**
 * Simulados. Um arquivo por prova em `content/_simulados/<slug>.pt.md`, só com frontmatter:
 * cada questão traz `ok` (certas) e `no` (erradas) como pares [texto, porquê], uma `rule` para decorar
 * e um `ref` (chave de um conceito do site ou link da documentação da AWS).
 * A letra da certa é sorteada aqui, sempre igual entre builds e bem distribuída entre A, B, C e D.
 */
const DIR = path.join(process.cwd(), "content", "_simulados");
const FILE_RE = /^([a-z0-9-]+)\.pt\.md$/;

interface RawQuestion {
  id: string;
  domain: string;
  service: string;
  q: string;
  ok: [string, string][];
  no: [string, string][];
  rule: string;
  ref: string;
}

export function examSlugs(): string[] {
  return fs
    .readdirSync(DIR)
    .map((f) => FILE_RE.exec(f)?.[1])
    .filter((s): s is string => Boolean(s))
    .sort((a, b) => a.localeCompare(b, "pt", { numeric: true }));
}

/** Sorteio com semente (mulberry32): o mesmo texto gera sempre a mesma ordem. */
function seeded(seed: string): () => number {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(list: T[], rnd: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function getExamDomains(locale: Locale): ExamDomain[] {
  return (getTrack("saa")?.domains ?? []).map((d) => ({ slug: d.slug, name: d.name[locale], tone: d.tone, weight: d.weight ?? 0 }));
}

export function getExam(locale: Locale, slug: string): Exam {
  const { data } = matter(fs.readFileSync(path.join(DIR, `${slug}.pt.md`), "utf8"));
  const raw = data.questions as RawQuestion[];
  const concepts = getConcepts(locale);
  const domains = getExamDomains(locale);
  const rnd = seeded(slug);
  // Cada letra aparece quase o mesmo número de vezes como certa.
  const slots = shuffle(raw.map((_, i) => i % 4), rnd);

  const questions = raw.map((r, i): ExamQuestion => {
    const fail = (msg: string): never => {
      throw new Error(`Simulado ${slug}, questão ${r.id ?? i + 1}: ${msg}`);
    };
    if (!r.id || !r.q || !r.rule || !r.service || !r.ref) fail("falta id, q, rule, service ou ref");
    if (!domains.some((d) => d.slug === r.domain)) fail(`domínio inválido "${r.domain}"`);
    if (!r.ok?.length || r.no?.length !== 3) fail("precisa de pelo menos 1 certa e exatamente 3 erradas");
    if ([...r.ok, ...r.no].some((o) => o.length !== 2 || !o[0] || !o[1])) fail("toda alternativa precisa de [texto, porquê]");

    const toOption = (correct: boolean) => ([text, why]: [string, string]): ExamOption => ({ text, why, correct });
    const right = r.ok.map(toOption(true));
    const wrong = shuffle(r.no.map(toOption(false)), rnd);
    const options = right.length === 1 ? [...wrong.slice(0, slots[i]), right[0], ...wrong.slice(slots[i])] : shuffle([...right, ...wrong], rnd);

    const external = r.ref.startsWith("https://");
    const concept = concepts.find((c) => c.key === r.ref);
    if (!external && !concept) fail(`conceito não existe "${r.ref}"`);

    return {
      id: r.id,
      domain: r.domain,
      service: r.service,
      question: r.q,
      options,
      picks: right.length,
      rule: r.rule,
      link: external ? { title: r.service, href: r.ref, external } : { title: concept!.title, href: href(locale, concept!.path), external },
    };
  });

  if (new Set(questions.map((q) => q.id)).size !== questions.length) throw new Error(`Simulado ${slug}: id repetido`);
  return { slug, title: String(data.title), focus: String(data.focus), questions };
}

export function getExams(locale: Locale): Exam[] {
  return examSlugs().map((s) => getExam(locale, s));
}
