"use client";

import { Fragment, useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { useDict } from "@/components/DictProvider";
import { fmt } from "@/lib/i18n";
import { findGlossary, glossaryText, splitGlossary } from "@/lib/glossary";
import { backMarks, splitMarks } from "@/lib/marks";

/**
 * Termo explicado: sublinhado pontilhado; passar o mouse (desktop) ou tocar (celular) abre um balão
 * com o nome por extenso e o que é. O balão vai para o <body> (portal) para não ficar preso
 * dentro do card 3D dos flashcards nem ser cortado por caixas com overflow.
 * Clicar no termo não vira o flashcard (stopPropagation).
 */
export function Term({ term, children }: { term: string; children?: React.ReactNode }) {
  const { lang, dict } = useDict();
  const entry = findGlossary(term);
  const [pos, setPos] = useState<{ left: number; top: number; above: boolean } | null>(null);
  const [pinned, setPinned] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const id = useId();

  const show = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const width = Math.min(300, window.innerWidth - 32);
    const left = Math.max(16, Math.min(r.left + r.width / 2 - width / 2, window.innerWidth - width - 16));
    const above = r.top > 200;
    setPos({ left, top: above ? r.top - 8 : r.bottom + 8, above });
  }, []);

  const hide = useCallback(() => {
    setPos(null);
    setPinned(false);
  }, []);

  useEffect(() => {
    if (!pos) return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && hide();
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) hide();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("scroll", hide, { passive: true, capture: true });
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", hide, { capture: true });
      window.removeEventListener("resize", hide);
    };
  }, [pos, hide]);

  if (!entry) return <>{children ?? term}</>;

  const toggle = (e: MouseEvent | KeyboardEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (pos && pinned) hide();
    else {
      show();
      setPinned(true);
    }
  };

  return (
    <>
      <span
        ref={ref}
        role="button"
        tabIndex={0}
        aria-label={fmt(dict.glossary.whatIs, { t: term })}
        aria-describedby={pos ? id : undefined}
        aria-expanded={!!pos}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") toggle(e);
        }}
        onTouchStart={(e) => e.stopPropagation()}
        onTouchEnd={(e) => e.stopPropagation()}
        onMouseEnter={show}
        onMouseLeave={() => !pinned && setPos(null)}
        onFocus={show}
        onBlur={() => !pinned && setPos(null)}
        className="cursor-help rounded-sm underline decoration-accent decoration-dotted decoration-2 underline-offset-[3px] outline-offset-2 hover:bg-accent-soft focus-visible:bg-accent-soft"
      >
        {children ?? term}
      </span>
      {pos &&
        createPortal(
          <span
            id={id}
            role="tooltip"
            style={{ left: pos.left, top: pos.top, width: Math.min(300, window.innerWidth - 32) }}
            className={`pointer-events-none fixed z-[60] block rounded-2xl border-[1.5px] border-line bg-surface px-4 py-3 text-left font-sans text-[14px] font-normal normal-case leading-relaxed tracking-normal text-ink shadow-[0_12px_30px_rgba(30,58,95,0.18)] ${pos.above ? "-translate-y-full" : ""}`}
          >
            <strong className="block font-display text-[13px] font-extrabold text-accent">
              {term} · {entry.name}
            </strong>
            {glossaryText(entry, lang)}
          </span>,
          document.body,
        )}
    </>
  );
}

/**
 * Texto simples (ex.: frente e verso de um flashcard) com os termos do glossário explicados
 * e o marca-texto: ==trecho== sempre; com `answer`, a resposta do começo do verso é marcada sozinha.
 */
export function GlossaryText({ text, seen, answer }: { text: string; seen?: Set<string>; answer?: boolean }) {
  const pieces = answer ? backMarks(text) : splitMarks(text);
  return (
    <>
      {pieces.map((piece, j) => {
        const parts = splitGlossary(piece.text, seen).map((p, i) =>
          typeof p === "string" ? p : <Term key={i} term={p.text} />,
        );
        return piece.mark ? <mark key={j}>{parts}</mark> : <Fragment key={j}>{parts}</Fragment>;
      })}
    </>
  );
}
