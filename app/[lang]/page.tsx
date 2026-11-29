import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DomainProgress, HomeCards, HomeHero, SectionTitle, type DomainInfo } from "@/components/home/HomeWidgets";
import { TopicIcon } from "@/components/icons";
import { getConcepts, getFlashcards, getTracks } from "@/lib/content";
import { getDictionary, href, isLocale, plural } from "@/lib/i18n";
import { tones } from "@/lib/tones";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return { title: { absolute: getDictionary(isLocale(lang) ? lang : "pt").meta.title } };
}

export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const tracks = getTracks();
  const concepts = getConcepts(lang);
  const cardKeys = getFlashcards(lang).map((c) => c.key);
  const cert = tracks.find((t) => t.kind === "cert");

  // Os grupos da SAA são serviços; o progresso por domínio sai do campo `domain` de cada conceito.
  const domains: DomainInfo[] = (cert?.domains ?? []).map((d) => ({
    slug: d.slug,
    path: `/${cert!.slug}/#dominio-${d.slug}`,
    num: d.order,
    name: d.name[lang],
    longName: d.longName?.[lang] ?? "",
    weight: d.weight,
    tone: d.tone,
    conceptKeys: concepts.filter((c) => c.track === cert!.slug && c.domain === d.slug).map((c) => c.key),
  }));

  return (
    <>
      <HomeHero hasContent={concepts.length > 0} examCode={cert?.code ?? "SAA-C03"} />

      <main className="px-5 pb-16 pt-6 sm:px-7">
        <div className="mx-auto flex max-w-[1040px] flex-col gap-14">
          <HomeCards cardKeys={cardKeys} />

          <section aria-labelledby="h-trk" className="flex flex-col gap-7">
            <SectionTitle id="h-trk" title={dict.home.tracksTitle}>
              {dict.home.tracksSub}
            </SectionTitle>
            <div className="grid gap-4 lg:grid-cols-3">
              {tracks.map((t, i) => {
                const items = concepts.filter((c) => c.track === t.slug);
                return (
                  <div key={t.slug} className="flex flex-col gap-3.5 rounded-[26px] border-[1.5px] border-line bg-surface px-6 pb-5 pt-6">
                    <div className="flex items-center gap-3.5">
                      <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full" style={{ background: tones[t.tone].soft }}>
                        <TopicIcon slug={t.slug} size={26} />
                      </span>
                      <div className="flex flex-col gap-0.5">
                        <span className="font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-muted">
                          {dict.home.track} {i + 1}
                        </span>
                        <h3 className="font-display text-xl font-extrabold">{t.name[lang]}</h3>
                      </div>
                    </div>
                    <p className="text-[15px] leading-normal text-muted">{t.description[lang]}</p>
                    {items.length > 0 ? (
                      <ul className="flex flex-col">
                        {items.slice(0, 5).map((c) => (
                          <li key={c.key}>
                            <Link href={href(lang, c.path)} className="flex items-center gap-2.5 py-2 text-[15px] font-semibold leading-snug text-ink no-underline hover:text-accent">
                              <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: tones[t.tone].strong }} />
                              {c.title}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="rounded-2xl bg-sunken p-3.5 text-sm text-muted">{dict.home.trackEmpty}</p>
                    )}
                    <Link href={href(lang, `/${t.slug}/`)} className="mt-auto pt-1.5 font-display text-sm font-extrabold">
                      {dict.home.openTrack} · {plural(items.length, dict.home.articlesOne, dict.home.articlesMany)} →
                    </Link>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Faixa de largura total com ondas (sai do padding do main). */}
        {domains.length > 0 && (
          <div className="-mx-5 -mb-16 mt-14 sm:-mx-7">
            <DomainProgress domains={domains} />
          </div>
        )}
      </main>
    </>
  );
}
