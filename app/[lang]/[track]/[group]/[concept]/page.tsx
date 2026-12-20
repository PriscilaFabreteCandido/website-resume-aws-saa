import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { LevelPicker, ReviewButton, Toc } from "@/components/concept/ConceptClient";
import { Quiz } from "@/components/concept/Quiz";
import { ClockIcon, GlobeIcon } from "@/components/icons";
import { DomainBadge } from "@/components/DomainBadge";
import { conceptParams, getConcept, getDomain, getGroup, getTrack } from "@/lib/content";
import { fmt, formatDate, getDictionary, href, isLocale, plural } from "@/lib/i18n";
import { renderMdx } from "@/lib/mdx";
import { tones } from "@/lib/tones";

export const dynamicParams = false;

// Gera [track], [group] e [concept] juntos ("bottom up"); o [lang] vem do layout.
// Todo conceito existe nos dois idiomas: sem tradução, cai no idioma disponível.
export function generateStaticParams() {
  return conceptParams();
}

type Params = Promise<{ lang: string; track: string; group: string; concept: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, track, group, concept } = await params;
  if (!isLocale(lang)) return {};
  const data = getConcept(lang, track, group, concept);
  return { title: data?.summary.title };
}

export default async function ConceptPage({ params }: { params: Params }) {
  const { lang, track: trackSlug, group: groupSlug, concept } = await params;
  if (!isLocale(lang)) notFound();
  const data = getConcept(lang, trackSlug, groupSlug, concept);
  const track = getTrack(trackSlug);
  const group = getGroup(trackSlug, groupSlug);
  if (!data || !track || !group) notFound();

  const dict = getDictionary(lang);
  const { summary, frontmatter, headings, prev, next, related } = data;
  const content = await renderMdx(data.body, dict, lang);
  const cards = frontmatter.flashcards?.length ?? 0;
  const quiz = frontmatter.quiz ?? [];
  // As questões entram no índice lateral, depois das seções do texto.
  const toc = quiz.length > 0 ? [...headings, { id: "questoes", text: dict.concept.quiz.title }] : headings;
  const groupName = group.name[lang];
  const domain = getDomain(track.slug, summary.domain);

  return (
    <div className="mx-auto flex max-w-[1080px] flex-wrap items-start justify-center gap-12 px-5 pb-16 pt-8 sm:px-10">
      <article lang={summary.locale === "pt" ? "pt-BR" : "en"} className="flex min-w-0 max-w-[700px] flex-[999_1_480px] flex-col gap-11">
        <header className="flex flex-col gap-4">
          <Breadcrumbs
            label={dict.nav.breadcrumb}
            items={[
              { name: track.name[lang], href: href(lang, `/${track.slug}/`) },
              { name: groupName, href: href(lang, `/${track.slug}/${group.slug}/`) },
              ...(summary.topic ? [{ name: summary.topic }] : []),
              { name: summary.title },
            ]}
          />
          <span className="flex flex-wrap items-center gap-2">
            <span
              className="rounded-full px-3.5 py-1 font-display text-xs font-extrabold uppercase tracking-[0.08em] text-[#1e3a5f]"
              style={{ background: tones[track.tone].soft }}
            >
              {track.name[lang]}
            </span>
            {/* Na SAA-C03: de qual domínio oficial da prova é este conceito. */}
            {domain && (
              <Link href={href(lang, `/${track.slug}/#dominio-${domain.slug}`)} className="no-underline" aria-label={`${dict.home.domain}: ${domain.name[lang]}`}>
                <DomainBadge domain={domain} lang={lang} size="md" />
              </Link>
            )}
          </span>
          {summary.example && (
            <p className="flex flex-wrap gap-x-2.5 rounded-2xl border-2 border-dashed border-warn bg-warn-soft px-4 py-3 text-sm text-warn">
              <strong className="font-extrabold">{dict.concept.example}</strong>
              <span>{dict.concept.exampleText}</span>
            </p>
          )}
          <h1 className="font-display text-[clamp(30px,4.5vw,40px)] font-extrabold leading-tight">{summary.title}</h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px] text-muted">
            <span className="rounded-full bg-accent-soft px-3 py-0.5 text-sm font-bold text-accent">{dict.concept.status[summary.status]}</span>
            <span className="flex items-center gap-1.5">
              <ClockIcon size={16} />
              {fmt(dict.concept.minutes, { n: summary.readingMinutes })}
            </span>
            {summary.updatedAt && <span>{fmt(dict.concept.updated, { d: formatDate(summary.updatedAt, lang) })}</span>}
            {summary.tags.length > 0 && (
              <span className="flex flex-wrap gap-1.5">
                {summary.tags.map((t) => (
                  <span key={t} className="rounded-full bg-sunken px-2.5 py-0.5 font-mono text-xs">
                    #{t}
                  </span>
                ))}
              </span>
            )}
          </div>
          {summary.isFallback && (
            <p lang={lang === "pt" ? "pt-BR" : "en"} className="flex items-center gap-2 text-sm text-muted">
              <GlobeIcon size={16} />
              {dict.concept.fallback}
            </p>
          )}
          {toc.length > 0 && (
            <details className="rounded-2xl border-[1.5px] border-line xl:hidden">
              <summary className="cursor-pointer px-4 py-3 font-bold">{dict.concept.toc}</summary>
              <ul className="flex flex-col px-2 pb-3">
                {toc.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="block rounded-xl px-3 py-2 text-muted no-underline hover:bg-sunken hover:text-ink">
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </header>

        <div className="mdx">{content}</div>

        {quiz.length > 0 && <Quiz questions={quiz} />}

        {frontmatter.references && frontmatter.references.length > 0 && (
          <section aria-labelledby="h-refs" className="flex flex-col gap-3 rounded-[26px] border-[1.5px] border-line px-6 py-5">
            <div className="flex flex-col gap-0.5">
              <h2 id="h-refs" className="font-display text-lg font-extrabold">
                {dict.concept.references}
              </h2>
              <p className="text-[15px] text-muted">{dict.concept.referencesHint}</p>
            </div>
            <ul className="flex flex-col gap-1">
              {frontmatter.references.map((r) => (
                <li key={r.url}>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-2.5 rounded-xl px-2 py-2 font-semibold no-underline hover:bg-sunken"
                  >
                    <span aria-hidden className="mt-0.5 text-muted">↗</span>
                    <span className="flex flex-col">
                      {r.title}
                      <span className="break-all font-mono text-xs font-normal text-muted">{r.url.replace("https://", "")}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {cards > 0 && (
          <section aria-labelledby="h-cards" className="flex flex-wrap items-center justify-between gap-4 rounded-[26px] bg-hero px-6 py-5">
            <div className="flex flex-col">
              <h2 id="h-cards" className="font-display text-lg font-extrabold">
                {dict.concept.flashcardsTitle}
              </h2>
              <p className="text-[15px] text-muted">{plural(cards, dict.concept.flashcardsOne, dict.concept.flashcardsMany)}</p>
            </div>
            <Link
              href={href(lang, `/flashcards/?modo=todos&conceito=${summary.key}`)}
              className="inline-flex h-12 items-center rounded-full bg-cta px-6 font-display font-extrabold text-on-cta no-underline"
            >
              {dict.concept.study}
            </Link>
            <div className="w-full">
              <LevelPicker conceptKey={summary.key} />
            </div>
          </section>
        )}

        <footer className="flex flex-col gap-6 border-t-[1.5px] border-line pt-3">
          <ReviewButton conceptKey={summary.key} />
          <nav aria-label={dict.concept.navLabel} className="grid grid-cols-2 gap-3">
            {prev ? (
              <Link href={href(lang, prev.path)} className="flex flex-col gap-1 rounded-[20px] border-[1.5px] border-line px-5 py-4 text-ink no-underline">
                <span className="text-[13px] text-muted">{dict.concept.prev}</span>
                <span className="font-display font-extrabold">{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link href={href(lang, next.path)} className="flex flex-col items-end gap-1 rounded-[20px] border-[1.5px] border-line px-5 py-4 text-right text-ink no-underline">
                <span className="text-[13px] text-muted">{dict.concept.next}</span>
                <span className="font-display font-extrabold">{next.title}</span>
              </Link>
            )}
          </nav>
          {related.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <h2 className="font-display text-xs font-extrabold uppercase tracking-[0.12em] text-muted">{dict.concept.related}</h2>
              <ul className="flex flex-wrap gap-2">
                {related.map((r) => (
                  <li key={r.label}>
                    {r.path ? (
                      <Link href={href(lang, r.path)} className="inline-flex h-10 items-center rounded-full bg-accent-soft px-4 font-display text-sm font-extrabold text-accent no-underline">
                        {r.label}
                      </Link>
                    ) : (
                      <span title={dict.concept.notWritten} className="inline-flex h-10 items-center rounded-full border-[1.5px] border-dashed border-line px-4 text-sm text-muted">
                        {r.label}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </footer>
      </article>

      <aside className="sticky top-6 hidden w-[220px] flex-col gap-5 pt-12 xl:flex">
        <Toc headings={toc} conceptKey={summary.key} path={summary.path} title={summary.title} />
        <ReviewButton conceptKey={summary.key} variant="small" />
      </aside>
    </div>
  );
}
