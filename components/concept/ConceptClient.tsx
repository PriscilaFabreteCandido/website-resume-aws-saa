"use client";

import { useEffect, useId, useState } from "react";
import { chevronMotion, Collapse } from "@/components/Collapse";
import { useDict } from "@/components/DictProvider";
import { ChevronRight } from "@/components/icons";
import { CONCEPT_LEVELS, conceptLevel, setConceptLevel, updateProgress, useProgress, type LevelChoice } from "@/lib/progress";
import type { Heading } from "@/types/content";
import { CheckIcon } from "@/components/icons";
import { sparks } from "@/lib/celebrate";

/** Botão "marcar como revisado" (salvo no progresso local). */
export function ReviewButton({ conceptKey, variant = "large" }: { conceptKey: string; variant?: "large" | "small" }) {
  const { dict } = useDict();
  const progress = useProgress();
  const done = Boolean(progress.concepts[conceptKey]?.reviewedAt);
  // Só o botão clicado desenha o ✓; ao abrir uma página já revisada ele aparece pronto.
  const [justMarked, setJustMarked] = useState(false);

  function toggle(e: React.MouseEvent) {
    setJustMarked(!done);
    if (!done) sparks(e.currentTarget);
    updateProgress((p) => {
      const concepts = { ...p.concepts };
      const entry = { ...concepts[conceptKey] };
      if (done) delete entry.reviewedAt;
      else entry.reviewedAt = new Date().toISOString();
      if (Object.keys(entry).length) concepts[conceptKey] = entry;
      else delete concepts[conceptKey];
      return { ...p, concepts };
    });
  }

  const base = "w-full rounded-full font-display font-extrabold transition-colors";
  const size = variant === "large" ? "h-[54px] text-base" : "h-[46px] text-sm";
  const look = done ? "bg-ok-soft text-ok" : variant === "large" ? "border-2 border-ink bg-surface text-ink" : "border-[1.5px] border-line bg-surface text-ink";

  return (
    <button type="button" onClick={toggle} aria-pressed={done} className={`${base} ${size} ${look}`}>
      {done ? (
        <span className="inline-flex items-center justify-center gap-1.5">
          <CheckIcon size={18} strokeWidth={3} className={`shrink-0 ${justMarked ? "check-draw" : ""}`} />
          {variant === "large" ? dict.concept.reviewedUndo : dict.concept.reviewedShort}
        </span>
      ) : (
        dict.concept.markReviewed
      )}
    </button>
  );
}

/** Marcador "revisado" usado nas listas de conceitos. */
export function ReviewedDot({ conceptKey }: { conceptKey: string }) {
  const { dict } = useDict();
  const progress = useProgress();
  const done = Boolean(progress.concepts[conceptKey]?.reviewedAt);
  return (
    <span
      title={done ? dict.group.reviewed : dict.group.notReviewed}
      className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-extrabold ${done ? "bg-ok-soft text-ok" : "border-2 border-line"}`}
    >
      {done ? "✓" : <span className="sr-only">{dict.group.notReviewed}</span>}
    </span>
  );
}

/**
 * Índice lateral: destaca a seção visível e guarda "de onde parei"
 * (conceito + seção) para o card da Home.
 */
export function Toc({
  headings,
  conceptKey,
  path,
  title,
}: {
  headings: Heading[];
  conceptKey: string;
  path: string;
  title: string;
}) {
  const { dict } = useDict();
  const [active, setActive] = useState(headings[0]?.id);

  useEffect(() => {
    const save = (section?: string) =>
      updateProgress((p) => ({
        ...p,
        lastVisited: { key: conceptKey, path, title, section, at: new Date().toISOString() },
      }));
    save(headings[0]?.text);

    const els = headings.map((h) => document.getElementById(h.id)).filter((e): e is HTMLElement => Boolean(e));
    if (!els.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) {
          const id = visible[0].target.id;
          setActive(id);
          save(headings.find((h) => h.id === id)?.text);
        }
      },
      { rootMargin: "0px 0px -70% 0px" },
    );
    els.forEach((e) => obs.observe(e));
    return () => obs.disconnect();
  }, [headings, conceptKey, path, title]);

  if (!headings.length) return null;
  return (
    <nav aria-label={dict.concept.toc} className="flex flex-col gap-0.5">
      <p className="mb-2 ml-3.5 font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-muted">{dict.concept.toc}</p>
      {headings.map((h) => (
        <a
          key={h.id}
          href={`#${h.id}`}
          aria-current={active === h.id ? "location" : undefined}
          className={`rounded-xl px-3.5 py-1.5 text-sm font-semibold no-underline ${
            active === h.id ? "bg-accent-soft text-accent" : "text-muted hover:text-ink"
          }`}
        >
          {h.text}
        </a>
      ))}
    </nav>
  );
}

/** Índice recolhível no topo do conceito (celular e telas sem o índice lateral). Abre e fecha com animação. */
export function TocCollapsible({ headings }: { headings: Heading[] }) {
  const { dict } = useDict();
  const [open, setOpen] = useState(false);
  const panelId = useId();

  if (!headings.length) return null;
  return (
    <div className="rounded-2xl border-[1.5px] border-line xl:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl px-4 text-left font-bold transition-colors hover:bg-sunken"
      >
        {dict.concept.toc}
        <ChevronRight size={18} className={`shrink-0 text-muted ${chevronMotion} ${open ? "-rotate-90" : "rotate-90"}`} />
      </button>
      <Collapse id={panelId} open={open}>
        <ul className="flex flex-col px-2 pb-3 pt-1">
          {headings.map((h) => (
            <li key={h.id}>
              <a href={`#${h.id}`} className="block rounded-xl px-3 py-2 text-muted no-underline hover:bg-sunken hover:text-ink">
                {h.text}
              </a>
            </li>
          ))}
        </ul>
      </Collapse>
    </div>
  );
}

const LEVEL_STYLES: Record<LevelChoice, string> = {
  revisar: "border-warn bg-warn-soft text-warn",
  normal: "border-accent bg-accent-soft text-accent",
  domino: "border-ok bg-ok-soft text-ok",
};

/**
 * Nível do conceito nos flashcards: Preciso revisar · Meio termo · Já domino.
 * Salvo no progresso local; dá para trocar a qualquer momento (aqui ou no card).
 */
export function LevelPicker({ conceptKey, compact = false }: { conceptKey: string; compact?: boolean }) {
  const { dict } = useDict();
  const t = dict.level;
  const progress = useProgress();
  const current = conceptLevel(progress, conceptKey);

  return (
    <div className="flex flex-col gap-2">
      {!compact && <p className="text-sm font-bold text-muted">{t.label}</p>}
      <div role="radiogroup" aria-label={t.groupLabel} className="grid grid-cols-3 gap-1.5">
        {CONCEPT_LEVELS.map((lv) => {
          const on = lv === current;
          return (
            <button
              key={lv}
              type="button"
              role="radio"
              aria-checked={on}
              title={t.hints[lv]}
              onClick={() => setConceptLevel(conceptKey, lv)}
              className={`min-h-11 rounded-full border-[1.5px] px-2 text-[13px] leading-tight transition-colors ${
                on ? `${LEVEL_STYLES[lv]} font-extrabold` : "border-line bg-surface font-semibold text-muted hover:bg-sunken hover:text-ink"
              }`}
            >
              {t.options[lv]}
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className="text-[13px] text-muted">
        {t.hints[current]}
      </p>
    </div>
  );
}
