import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EmptyState } from "@/components/EmptyState";
import { ReviewedDot } from "@/components/concept/ConceptClient";
import { TopicIcon } from "@/components/icons";
import { DomainBadge } from "@/components/DomainBadge";
import { getConcepts, getDomain, getGroup, getTrack, groupByTopic, groupParams } from "@/lib/content";
import { fmt, getDictionary, href, isLocale } from "@/lib/i18n";
import { tones } from "@/lib/tones";

export const dynamicParams = false;

// Gera [track] e [group] juntos ("bottom up"); o [lang] vem do layout.
export function generateStaticParams() {
  return groupParams();
}

type Params = Promise<{ lang: string; track: string; group: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, track, group } = await params;
  const g = getGroup(track, group);
  return { title: g && isLocale(lang) ? g.name[lang] : undefined };
}

export default async function GroupPage({ params }: { params: Params }) {
  const { lang, track: trackSlug, group: groupSlug } = await params;
  if (!isLocale(lang)) notFound();
  const track = getTrack(trackSlug);
  const group = getGroup(trackSlug, groupSlug);
  if (!track || !group) notFound();
  const dict = getDictionary(lang);
  const concepts = getConcepts(lang).filter((c) => c.track === trackSlug && c.group === groupSlug);
  const cardCount = concepts.reduce((s, c) => s + c.cardCount, 0);
  const isCert = track.kind === "cert";

  return (
    <main className="mx-auto flex max-w-[880px] flex-col gap-8 px-5 pb-16 pt-8 sm:px-10">
      <Breadcrumbs
        label={dict.nav.breadcrumb}
        items={[
          { name: dict.nav.home, href: href(lang) },
          { name: track.name[lang], href: href(lang, `/${track.slug}/`) },
          { name: group.name[lang] },
        ]}
      />

      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex items-center gap-4">
          <span aria-hidden className="grid size-16 shrink-0 place-items-center rounded-full" style={{ background: tones[group.tone].soft }}>
            <TopicIcon slug={group.slug} size={30} />
          </span>
          <div className="flex flex-col gap-1">
            {(group.weight || isCert) && (
              <p className="font-display text-xs font-extrabold uppercase tracking-[0.12em] text-muted">
                {track.name[lang]}
                {group.weight ? ` · ${fmt(dict.track.weight, { w: group.weight })}` : ""}
              </p>
            )}
            <h1 className="font-display text-[clamp(28px,4vw,38px)] font-extrabold leading-tight">{group.longName?.[lang] ?? group.name[lang]}</h1>
            {group.longName && <p className="text-muted">{group.name[lang]}</p>}
          </div>
        </div>
        <div className="flex gap-6">
          <p className="flex flex-col">
            <span className="font-display text-2xl font-extrabold">{concepts.length}</span>
            <span className="text-sm text-muted">{dict.group.concepts}</span>
          </p>
          <p className="flex flex-col">
            <span className="font-display text-2xl font-extrabold">{cardCount}</span>
            <span className="text-sm text-muted">{dict.group.flashcards}</span>
          </p>
        </div>
      </div>

      {concepts.length === 0 ? (
        <EmptyState title={dict.group.emptyTitle} text={dict.group.emptyText}>
          <code className="mt-2 block max-w-full overflow-x-auto rounded-2xl bg-sunken px-4 py-3 text-left font-mono text-[13px]">
            content/{track.slug}/{group.slug}/&lt;slug&gt;.{lang}.mdx
          </code>
          <p className="text-sm text-muted">{dict.group.templateHint}</p>
        </EmptyState>
      ) : (
        <>
          {/* Um bloco por tópico (IAM, VPC...); conceitos sem tópico ficam num bloco sem título. */}
          {groupByTopic(concepts).map((s) => (
            <section key={s.topic ?? "__sem-topico"} aria-label={s.topic ?? undefined} className="flex flex-col gap-2.5">
              {s.topic && <h2 className="font-display text-sm font-extrabold uppercase tracking-[0.12em] text-muted">{s.topic}</h2>}
              <ul className="flex flex-col overflow-hidden rounded-[26px] border-[1.5px] border-line">
                {s.concepts.map((c) => (
                  <li key={c.key} className="border-b-[1.5px] border-line last:border-b-0">
                    <Link href={href(lang, c.path)} className="flex items-center gap-3.5 px-5 py-4 text-ink no-underline hover:bg-sunken">
                      <ReviewedDot conceptKey={c.key} />
                      <span className="flex flex-1 flex-col gap-1">
                        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-bold">
                          {c.title}
                          {isCert && <DomainBadge domain={getDomain(track.slug, c.domain)} lang={lang} />}
                        </span>
                        {c.tags.length > 0 && <span className="font-mono text-xs text-muted">#{c.tags.join(" #")}</span>}
                      </span>
                      <span className="text-sm text-muted">{fmt(dict.concept.minutes, { n: c.readingMinutes })}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {cardCount > 0 && (
            <Link
              href={href(lang, `/flashcards/?modo=todos&grupo=${track.slug}/${group.slug}`)}
              className="self-start rounded-full bg-cta px-6 py-3 font-display font-extrabold text-on-cta no-underline"
            >
              {dict.group.studyCards}
            </Link>
          )}
        </>
      )}
    </main>
  );
}
