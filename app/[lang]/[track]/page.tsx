import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ReviewedDot } from "@/components/concept/ConceptClient";
import { TopicIcon } from "@/components/icons";
import { DomainBadge } from "@/components/DomainBadge";
import { getConcepts, getDomain, getTrack, groupByTopic, trackParams } from "@/lib/content";
import { fmt, getDictionary, href, isLocale, plural } from "@/lib/i18n";
import { tones } from "@/lib/tones";

export const dynamicParams = false;

export function generateStaticParams() {
  return trackParams();
}

type Params = Promise<{ lang: string; track: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, track } = await params;
  const t = getTrack(track);
  return { title: t && isLocale(lang) ? t.name[lang] : undefined };
}

export default async function TrackPage({ params }: { params: Params }) {
  const { lang, track: slug } = await params;
  if (!isLocale(lang)) notFound();
  const track = getTrack(slug);
  if (!track) notFound();
  const dict = getDictionary(lang);
  const concepts = getConcepts(lang).filter((c) => c.track === slug);

  return (
    <main className="mx-auto flex max-w-[880px] flex-col gap-10 px-5 pb-16 pt-8 sm:px-10">
      <div className="flex flex-col gap-4">
        <Breadcrumbs label={dict.nav.breadcrumb} items={[{ name: dict.nav.home, href: href(lang) }, { name: track.name[lang] }]} />
        <div className="flex items-center gap-4">
          <span aria-hidden className="grid size-16 shrink-0 place-items-center rounded-full" style={{ background: tones[track.tone].soft }}>
            <TopicIcon slug={track.slug} size={30} />
          </span>
          <h1 className="font-display text-[clamp(30px,4vw,40px)] font-extrabold leading-tight">{track.name[lang]}</h1>
        </div>
        {track.description[lang] && <p className="max-w-[640px] text-lg leading-relaxed text-muted">{track.description[lang]}</p>}
      </div>

      <section aria-labelledby="h-groups" className="flex flex-col gap-4">
        <h2 id="h-groups" className="font-display text-sm font-extrabold uppercase tracking-[0.14em] text-muted">
          {track.domains ? dict.track.servicesTitle : dict.track.groupsTitle}
        </h2>
        {track.groups.map((g) => {
          const items = concepts.filter((c) => c.group === g.slug);
          return (
            <div key={g.slug} className="rounded-[26px] border-[1.5px] border-line p-5 sm:p-6">
              <Link href={href(lang, `/${track.slug}/${g.slug}/`)} className="flex items-center gap-4 text-ink no-underline">
                <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full" style={{ background: tones[g.tone].soft }}>
                  <TopicIcon slug={g.slug} size={24} />
                </span>
                <span className="flex flex-1 flex-col">
                  <span className="font-display text-lg font-extrabold">{g.name[lang]}</span>
                  <span className="text-sm text-muted">
                    {g.longName?.[lang] ? `${g.longName[lang]} · ` : ""}
                    {g.weight ? `${fmt(dict.track.weight, { w: g.weight })} · ` : ""}
                    {plural(items.length, dict.track.conceptsOne, dict.track.conceptsMany)}
                  </span>
                </span>
                <span aria-hidden className="text-muted">→</span>
              </Link>
              {items.length > 0 && (
                <div className="mt-3 flex flex-col gap-2 border-t-[1.5px] border-line pt-2">
                  {groupByTopic(items).map((s) => (
                    <div key={s.topic ?? "__sem-topico"}>
                      {s.topic && (
                        <p className="px-2 pb-1 pt-2 font-display text-xs font-extrabold uppercase tracking-[0.12em] text-muted">{s.topic}</p>
                      )}
                      <ul className="flex flex-col">
                        {s.concepts.map((c) => (
                          <li key={c.key}>
                            <Link href={href(lang, c.path)} className="flex items-center gap-3 rounded-xl px-2 py-2.5 font-semibold text-ink no-underline hover:bg-sunken">
                              <ReviewedDot conceptKey={c.key} />
                              <span className="flex flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
                                {c.title}
                                <DomainBadge domain={getDomain(track.slug, c.domain)} lang={lang} />
                              </span>
                              <span className="text-sm font-normal text-muted">{fmt(dict.concept.minutes, { n: c.readingMinutes })}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Só na certificação: os mesmos conceitos vistos pelos 4 domínios oficiais da prova. */}
      {track.domains && (
        <section id="dominios" aria-labelledby="h-domains" className="flex scroll-mt-6 flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="h-domains" className="font-display text-sm font-extrabold uppercase tracking-[0.14em] text-muted">
              {dict.track.domainsTitle}
            </h2>
            <p className="text-sm text-muted">{dict.track.domainsHint}</p>
          </div>
          {track.domains.map((d) => {
            const items = concepts.filter((c) => c.domain === d.slug);
            return (
              <div key={d.slug} id={`dominio-${d.slug}`} className="scroll-mt-6 rounded-[26px] border-[1.5px] border-line p-5 sm:p-6">
                <div className="flex items-center gap-4">
                  <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full" style={{ background: tones[d.tone].soft }}>
                    <TopicIcon slug={d.slug} size={24} />
                  </span>
                  <span className="flex flex-1 flex-col">
                    <span className="font-display text-lg font-extrabold">
                      {d.order} · {d.name[lang]}
                    </span>
                    <span className="text-sm text-muted">
                      {d.longName?.[lang] ? `${d.longName[lang]} · ` : ""}
                      {d.weight ? `${fmt(dict.track.weight, { w: d.weight })} · ` : ""}
                      {plural(items.length, dict.track.conceptsOne, dict.track.conceptsMany)}
                    </span>
                  </span>
                </div>
                {items.length > 0 && (
                  <ul className="mt-3 flex flex-col border-t-[1.5px] border-line pt-2">
                    {items.map((c) => (
                      <li key={c.key}>
                        <Link href={href(lang, c.path)} className="flex items-center gap-3 rounded-xl px-2 py-2.5 font-semibold text-ink no-underline hover:bg-sunken">
                          <ReviewedDot conceptKey={c.key} />
                          <span className="flex-1">{c.title}</span>
                          <span className="rounded-full bg-sunken px-2.5 py-0.5 font-display text-[11px] font-extrabold text-muted">
                            {track.groups.find((g) => g.slug === c.group)?.name[lang]}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </section>
      )}
    </main>
  );
}
