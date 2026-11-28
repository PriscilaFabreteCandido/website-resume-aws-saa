"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useDict } from "@/components/DictProvider";
import { Mascot } from "@/components/Mascot";
import { BookIcon, RetryIcon, TopicIcon } from "@/components/icons";
import { fmt, href, plural } from "@/lib/i18n";
import { clearProgress, exportProgress, importProgress, useProgress } from "@/lib/progress";
import { tones } from "@/lib/tones";
import type { Tone } from "@/types/content";

/** Nuvenzinhas de fundo do hero: posição, tamanho, transparência e velocidade de cada uma. */
const HERO_CLOUDS: { pos: React.CSSProperties; w: number; o: number; anim: string; mobile?: boolean }[] = [
  { pos: { left: "3%", top: 18 }, w: 74, o: 0.9, anim: "cloud-a", mobile: true },
  { pos: { left: "26%", top: 6 }, w: 46, o: 0.7, anim: "cloud-c" },
  { pos: { left: "44%", top: 56 }, w: 62, o: 0.75, anim: "cloud-b" },
  { pos: { right: "4%", top: 10 }, w: 56, o: 0.8, anim: "cloud-c", mobile: true },
  { pos: { right: "30%", top: 150 }, w: 96, o: 0.55, anim: "cloud-a" },
  { pos: { left: "14%", top: 175 }, w: 58, o: 0.55, anim: "cloud-b" },
  { pos: { left: "58%", top: 200 }, w: 40, o: 0.6, anim: "cloud-c", mobile: true },
  { pos: { right: "2%", top: 215 }, w: 70, o: 0.65, anim: "cloud-b" },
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
    <section aria-labelledby="h-hero" className="relative overflow-hidden bg-hero px-5 pb-16 pt-5 sm:px-7 md:pb-24 md:pt-7">
      {/* Nuvenzinhas que passeiam ao fundo; no celular só as que não ficam atrás do título. */}
      {HERO_CLOUDS.map((c, i) => (
        <span key={i} aria-hidden className={`${c.anim} absolute ${c.mobile ? "block" : "hidden md:block"}`} style={c.pos}>
          <CloudShape width={c.w} opacity={c.o} />
        </span>
      ))}
      {/*
        Grade com 2 colunas:
          celular → [título | nuvem pequena] em cima; frase e botão ocupam a largura toda embaixo.
          desktop → texto e botão à esquerda; nuvem grande à direita, centralizada na altura.
      */}
      <div className="relative mx-auto grid max-w-[1040px] grid-cols-[1fr_auto] items-center gap-x-3 gap-y-4 md:gap-x-8 md:gap-y-3.5">
        <div className="rise col-start-1 row-start-1 flex flex-col gap-2 self-end md:gap-3.5">
          <p className="font-display text-xs font-extrabold uppercase tracking-[0.14em] text-accent">
            {examCode}
            <span className="hidden md:inline"> · Solutions Architect</span>
          </p>
          <h1 id="h-hero" className="font-display text-[clamp(30px,5vw,42px)] font-extrabold leading-tight">
            {dict.home.hello}
          </h1>
        </div>

        <div className="col-start-2 row-start-1 self-end md:row-span-2 md:self-center">
          <span className="block md:hidden">
            <Mascot mood={hasContent ? "happy" : "sleepy"} size={165} />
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
  const wrong = cardKeys.filter((k) => progress.cards[k]?.lastRating === 0).length;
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
            <Link href={href(lang, "/flashcards/?modo=errei")} className="text-[15px] font-bold">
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

export function ProgressBackup() {
  const { dict } = useDict();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!window.confirm(dict.progress.confirmImport)) return;
    const ok = await importProgress(file);
    setMessage({ ok, text: ok ? dict.progress.imported : dict.progress.importError });
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-sunken px-6 py-4">
      <div className="flex flex-col">
        <p className="text-[15px] text-muted">{dict.progress.localOnly}</p>
        {message && (
          <p role="status" className={`text-sm font-bold ${message.ok ? "text-ok" : "text-bad"}`}>
            {message.text}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={exportProgress}
          className="h-11 rounded-full border-[1.5px] border-line bg-surface px-5 text-sm font-bold text-ink"
        >
          {dict.progress.export}
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="h-11 rounded-full border-[1.5px] border-line bg-surface px-5 text-sm font-bold text-ink"
        >
          {dict.progress.import}
        </button>
        <button
          type="button"
          onClick={() => {
            if (!window.confirm(dict.progress.confirmClear)) return;
            clearProgress();
            setMessage({ ok: true, text: dict.progress.cleared });
          }}
          className="h-11 rounded-full border-[1.5px] border-bad/40 bg-surface px-5 text-sm font-bold text-bad"
        >
          {dict.progress.clear}
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onFile} />
      </div>
    </div>
  );
}
