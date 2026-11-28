"use client";

import { useEffect, useState } from "react";
import { useDict } from "@/components/DictProvider";
import { updateProgress, useProgress } from "@/lib/progress";
import type { Heading } from "@/types/content";

/** Botão "marcar como revisado" (salvo no progresso local). */
export function ReviewButton({ conceptKey, variant = "large" }: { conceptKey: string; variant?: "large" | "small" }) {
  const { dict } = useDict();
  const progress = useProgress();
  const done = Boolean(progress.concepts[conceptKey]?.reviewedAt);

  function toggle() {
    updateProgress((p) => {
      const concepts = { ...p.concepts };
      if (done) delete concepts[conceptKey];
      else concepts[conceptKey] = { reviewedAt: new Date().toISOString() };
      return { ...p, concepts };
    });
  }

  const base = "w-full rounded-full font-display font-extrabold transition-colors";
  const size = variant === "large" ? "h-[54px] text-base" : "h-[46px] text-sm";
  const look = done ? "bg-ok-soft text-ok" : variant === "large" ? "border-2 border-ink bg-surface text-ink" : "border-[1.5px] border-line bg-surface text-ink";

  return (
    <button type="button" onClick={toggle} aria-pressed={done} className={`${base} ${size} ${look}`}>
      {done ? (variant === "large" ? dict.concept.reviewedUndo : dict.concept.reviewedShort) : dict.concept.markReviewed}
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
