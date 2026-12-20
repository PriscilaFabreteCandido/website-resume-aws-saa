"use client";

import Link from "next/link";
import { useDict } from "@/components/DictProvider";
import { Mascot } from "@/components/Mascot";
import { BookIcon, RetryIcon, TopicIcon } from "@/components/icons";
import { fmt, href, plural } from "@/lib/i18n";
import { useProgress } from "@/lib/progress";
import { tones } from "@/lib/tones";
import type { Tone } from "@/types/content";

/**
 * Nuvenzinhas de fundo do hero. Ficam só em duas zonas que nunca têm texto:
 *   - a faixa de "céu" acima do SAA-C03 (o hero tem padding de topo maior para isso);
 *   - em cima da onda do rodapé do hero, abaixo do botão.
 * `only`: "mobile" ou "desktop" (sem valor = desktop). No celular o topo é mais baixo,
 * então lá ficam só nuvenzinhas pequenas, longe do mascote.
 */
const HERO_CLOUDS: { pos: React.CSSProperties; w: number; o: number; anim: string; only?: "mobile" }[] = [
  // celular: nuvens pequenas no topo, do lado esquerdo e no meio
  { pos: { left: "4%", top: 4 }, w: 38, o: 0.9, anim: "cloud-a", only: "mobile" },
  { pos: { left: "26%", top: 6 }, w: 26, o: 0.7, anim: "cloud-c", only: "mobile" },
  // faixa de céu (topo, desktop)
  { pos: { left: "3%", top: 8 }, w: 56, o: 0.9, anim: "cloud-a" },
  { pos: { left: "24%", top: 20 }, w: 40, o: 0.7, anim: "cloud-c" },
  { pos: { left: "45%", top: 6 }, w: 54, o: 0.8, anim: "cloud-b" },
  { pos: { right: "26%", top: 18 }, w: 42, o: 0.7, anim: "cloud-c" },
  { pos: { right: "4%", top: 4 }, w: 60, o: 0.85, anim: "cloud-a" },
  // em cima da onda (embaixo)
  { pos: { left: "8%", bottom: 50 }, w: 52, o: 0.75, anim: "cloud-b" },
  { pos: { left: "38%", bottom: 56 }, w: 44, o: 0.65, anim: "cloud-c" },
  { pos: { right: "12%", bottom: 48 }, w: 58, o: 0.7, anim: "cloud-a" },
];

function CloudShape({ width, opacity }: { width: number; opacity: number }) {
  return (
    <svg viewBox="0 0 100 60" width={width} height={width * 0.6} aria-hidden style={{ display: "block", opacity }}>
      <path d="M25 55C11 55 5 44 12 36 9 24 22 16 33 22 38 8 62 6 70 20 82 16 95 26 92 38 100 42 98 55 86 55Z" fill="var(--bg)" />
    </svg>
  );
}

export function HomeHero({ hasContent, examCode }: { hasContent: boolean; examCode: string }) {
  const { lang, dict } = useDict();
  const progress = useProgress();

  return (
    <section aria-labelledby="h-hero" className="relative overflow-hidden bg-hero px-5 pb-14 pt-6 sm:px-7 md:pb-24 md:pt-16">
      {/* Nuvenzinhas que passeiam ao fundo, só onde não há texto. */}
      {HERO_CLOUDS.map((c, i) => (
        <span key={i} aria-hidden className={`${c.anim} absolute ${c.only === "mobile" ? "block md:hidden" : "hidden md:block"}`} style={c.pos}>
          <CloudShape width={c.w} opacity={c.o} />
        </span>
      ))}
      {/*
        Grade com 2 colunas:
          celular → [título | nuvem pequena] em cima; frase e botão ocupam a largura toda embaixo.
          desktop → texto e botão à esquerda; nuvem grande à direita, centralizada na altura.
      */}
      {/* Celular: título e nuvem formam um par centralizado (sem buraco no meio). Desktop: texto à esquerda, nuvem à direita. */}
      <div className="relative mx-auto grid max-w-[1040px] grid-cols-[minmax(0,max-content)_auto] items-center justify-center gap-x-3 gap-y-4 md:grid-cols-[1fr_auto] md:justify-normal md:gap-x-8 md:gap-y-3.5">
        <div className="rise col-start-1 row-start-1 flex flex-col gap-2 self-center md:gap-3.5 md:self-end">
          <p className="font-display text-xs font-extrabold uppercase tracking-[0.14em] text-accent">
            {examCode}
            <span className="hidden md:inline"> · Solutions Architect</span>
          </p>
          {/* No celular o título cresce com a tela (9vw) para dividir o espaço com a nuvem, sem buraco no meio. */}
          <h1 id="h-hero" className="font-display text-[clamp(30px,9vw,42px)] font-extrabold leading-tight md:text-[clamp(30px,5vw,42px)]">
            {/* Quebra fixa no celular: a coluna fica só da largura da linha maior, colada na nuvem. */}
            {dict.home.helloTop}
            <br className="md:hidden" /> {dict.home.helloBottom}
          </h1>
        </div>

        <div className="col-start-2 row-start-1 self-center md:row-span-2">
          {/* Celular: a nuvem acompanha a largura da tela (44vw, entre 140 e 210px). */}
          <span className="block w-[clamp(140px,44vw,210px)] md:hidden">
            <Mascot mood={hasContent ? "happy" : "sleepy"} fluid />
          </span>
          <span className="hidden md:block">
            <Mascot mood={hasContent ? "happy" : "sleepy"} size={280} />
          </span>
        </div>

        {!hasContent && (
          <p className="rise col-span-2 row-start-2 text-lg leading-relaxed text-muted md:col-span-1 md:self-start">{dict.home.emptyHero}</p>
        )}

        {hasContent && (
          <div className="rise col-span-2 row-start-2 flex flex-col gap-3 md:col-span-1 md:mt-2 md:flex-row md:items-center md:gap-5 md:self-start">
            <Link
              href={href(lang, "/flashcards/")}
              className="inline-flex h-[52px] w-full items-center justify-center rounded-full bg-cta px-7 font-display text-base font-extrabold text-on-cta no-underline md:w-auto"
            >
              {dict.home.start}
            </Link>
            {progress.lastVisited && (
              <Link href={href(lang, progress.lastVisited.path)} className="text-center text-[15px] font-bold text-ink md:text-left">
                {dict.home.continueReading} →
              </Link>
            )}
          </div>
        )}
      </div>
      <svg viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden className="absolute inset-x-0 -bottom-px block h-[70px] w-full">
        <path d="M0 40C240 80 480 0 720 30S1200 70 1440 20V80H0Z" fill="var(--bg)" />
      </svg>
    </section>
  );
}

export function HomeCards({ cardKeys }: { cardKeys: string[] }) {
  const { lang, dict } = useDict();
  const progress = useProgress();
  const wrong = cardKeys.filter((k) => progress.cards[k]?.lastRating === 0 && !progress.cards[k]?.mastered).length;
  const last = progress.lastVisited;

  // Na primeira visita não há histórico: os cards só aparecem quando têm algo a mostrar.
  if (!last && wrong === 0) return null;

  return (
    <div className={`grid gap-4 ${last && wrong > 0 ? "md:grid-cols-2" : ""}`}>
      {last && (
        <section aria-labelledby="h-cont" className="flex items-start gap-4 rounded-3xl bg-accent-soft px-6 py-5">
          <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-surface text-accent">
            <BookIcon size={22} />
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id="h-cont" className="font-display text-xs font-extrabold uppercase tracking-[0.1em] text-accent">
              {dict.home.continueTitle}
            </h2>
            <Link href={href(lang, last.path)} className="font-display text-lg font-extrabold leading-snug text-ink no-underline">
              {last.title}
            </Link>
            {last.section && <p className="text-[15px] text-muted">{fmt(dict.home.stoppedAt, { s: last.section })}</p>}
          </div>
        </section>
      )}

      {wrong > 0 && (
        <section aria-labelledby="h-err" className="flex items-start gap-4 rounded-3xl bg-warn-soft px-6 py-5">
          <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-surface text-warn">
            <RetryIcon size={22} />
          </span>
          <div className="flex flex-col gap-1">
            <h2 id="h-err" className="font-display text-xs font-extrabold uppercase tracking-[0.1em] text-warn">
              {dict.home.wrongTitle}
            </h2>
            <p className="font-display text-lg font-extrabold">{plural(wrong, dict.home.wrongOne, dict.home.wrongMany)}</p>
            <Link href={href(lang, "/flashcards/?modo=revisar")} className="text-[15px] font-bold">
              {dict.home.wrongAction} →
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

export interface DomainInfo {
  slug: string;
  path: string;
  num: number;
  name: string;
  longName: string;
  weight?: number;
  tone: Tone;
  conceptKeys: string[];
}

export function DomainProgress({ domains }: { domains: DomainInfo[] }) {
  const { lang, dict } = useDict();
  const progress = useProgress();
  const total = domains.reduce((s, d) => s + d.conceptKeys.length, 0);
  const reviewed = domains.reduce((s, d) => s + d.conceptKeys.filter((k) => progress.concepts[k]?.reviewedAt).length, 0);

  return (
    // Faixa pastel com ondas em cima e embaixo, no mesmo estilo do hero "Bora revisar".
    <section aria-labelledby="h-prog" className="relative bg-hero px-5 py-24 sm:px-7">
      <svg viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden className="absolute inset-x-0 -top-px block h-[60px] w-full">
        <path d="M0 0H1440V36C1200 70 960 6 720 36S240 66 0 22Z" fill="var(--bg)" />
      </svg>
      <svg viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden className="absolute inset-x-0 -bottom-px block h-[60px] w-full">
        <path d="M0 40C240 80 480 0 720 30S1200 70 1440 20V80H0Z" fill="var(--bg)" />
      </svg>
      <div className="relative mx-auto flex max-w-[1040px] flex-col gap-7">
      <SectionTitle id="h-prog" title={dict.home.progressTitle}>
        {total > 0 ? fmt(dict.home.progressLine, { r: reviewed, t: total }) : dict.home.progressEmpty}
      </SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {domains.map((d) => {
          const n = d.conceptKeys.length;
          const r = d.conceptKeys.filter((k) => progress.concepts[k]?.reviewedAt).length;
          const pct = n ? Math.round((r / n) * 100) : 0;
          return (
            <Link
              key={d.slug}
              href={href(lang, d.path)}
              className="flex flex-col items-center gap-3 rounded-[26px] border-[1.5px] border-line bg-surface px-5 pb-6 pt-7 text-center text-ink no-underline"
            >
              <span aria-hidden className="grid size-[72px] place-items-center rounded-full" style={{ background: tones[d.tone].soft }}>
                <TopicIcon slug={d.slug} size={30} />
              </span>
              <span className="font-display text-xs font-extrabold uppercase tracking-[0.12em] text-muted">
                {dict.home.domain} {d.num}
                {d.weight ? ` · ${d.weight}%` : ""}
              </span>
              <span className="font-display text-xl font-extrabold">{d.name}</span>
              <span className="text-sm leading-normal text-muted">{d.longName}</span>
              <span className="mt-1.5 flex w-full flex-col gap-2">
                <span
                  role="progressbar"
                  aria-label={d.name}
                  aria-valuemin={0}
                  aria-valuemax={n}
                  aria-valuenow={r}
                  className="block h-2 overflow-hidden rounded bg-sunken"
                >
                  <span className="block h-full rounded transition-[width]" style={{ width: `${pct}%`, background: tones[d.tone].strong }} />
                </span>
                <span className="text-sm font-semibold text-muted">
                  {n ? fmt(dict.home.reviewedOf, { r, t: n }) : dict.home.noConceptsYet}
                </span>
              </span>
            </Link>
          );
        })}
      </div>
      </div>
    </section>
  );
}

export function SectionTitle({ id, title, children }: { id: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <h2 id={id} className="font-display text-sm font-extrabold uppercase tracking-[0.14em]">
        {title}
      </h2>
      <span aria-hidden className="h-[3px] w-9 rounded bg-cta" />
      {children && <p className="max-w-[540px] text-[15px] leading-relaxed text-muted">{children}</p>}
    </div>
  );
}
