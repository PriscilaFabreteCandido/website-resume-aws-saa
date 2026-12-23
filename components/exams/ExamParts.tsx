"use client";

import Link from "next/link";
import { useDict } from "@/components/DictProvider";
import type { ExamQuestion } from "@/types/content";

const LETTERS = "ABCDEFGH";

/** Alternativas. Com `reveal`, travam e mostram a certa e o porquê de cada uma. */
export function OptionList({
  question,
  picked,
  reveal,
  onPick,
}: {
  question: ExamQuestion;
  picked: number[];
  reveal: boolean;
  onPick?: (i: number) => void;
}) {
  const { dict } = useDict();
  const t = dict.concept.quiz;
  return (
    <ul className="flex flex-col gap-2.5" role="list">
      {question.options.map((o, i) => {
        const isPick = picked.includes(i);
        const look = reveal
          ? o.correct
            ? "border-ok bg-ok-soft"
            : isPick
              ? "border-bad bg-bad-soft"
              : "border-line bg-surface"
          : isPick
            ? "border-accent bg-accent-soft"
            : "border-line bg-surface hover:border-ink";
        const badge = reveal
          ? o.correct
            ? "bg-ok text-surface"
            : isPick
              ? "bg-bad text-surface"
              : "bg-sunken text-ink"
          : isPick
            ? "bg-accent text-surface"
            : "bg-sunken text-ink";
        return (
          <li key={i}>
            <button
              type="button"
              disabled={reveal}
              aria-pressed={isPick}
              onClick={() => onPick?.(i)}
              className={`flex min-h-[48px] w-full items-start gap-3 rounded-2xl border-[1.5px] px-4 py-3 text-left transition-colors disabled:cursor-default ${look}`}
            >
              <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full font-display text-sm font-extrabold ${badge}`}>
                {reveal && o.correct ? "✓" : reveal && isPick ? "✕" : LETTERS[i]}
              </span>
              <span className="flex min-w-0 flex-col gap-1.5 pt-0.5">
                <span className="leading-snug">{o.text}</span>
                {reveal && isPick && <span className="font-display text-[13px] font-extrabold">{dict.exams.yourPick}</span>}
                {reveal && (
                  <span className={`text-[14px] leading-snug ${o.correct ? "text-ok" : "text-muted"}`}>
                    <strong className="font-bold">{o.correct ? t.whyRight : t.whyWrong}</strong> {o.why}
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Depois de responder: acertou/errou, a regra para decorar e onde estudar. */
export function Explanation({ question, right }: { question: ExamQuestion; right: boolean }) {
  const { dict } = useDict();
  return (
    <div className="flex flex-col gap-3">
      <p className={`self-start rounded-full px-4 py-1 font-display font-extrabold ${right ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"}`}>
        {right ? dict.concept.quiz.right : dict.concept.quiz.wrong}
      </p>
      <div className="flex flex-col gap-1.5 rounded-[22px] bg-yellow-soft px-5 py-4">
        <p className="font-display text-sm font-extrabold">{dict.exams.rule}</p>
        <p className="text-[17px] font-semibold leading-snug">{question.rule}</p>
      </div>
      <StudyLink question={question} />
    </div>
  );
}

/** Link do conteúdo: página do site ou, se o assunto ainda não tem página, documentação da AWS. Abre em outra aba. */
export function StudyLink({ question }: { question: ExamQuestion }) {
  const { dict } = useDict();
  const { link } = question;
  const cls =
    "inline-flex min-h-11 max-w-full items-center self-start rounded-2xl bg-accent-soft px-4 py-2.5 text-[15px] font-bold leading-snug text-accent no-underline";
  return link.external ? (
    <a href={link.href} target="_blank" rel="noopener noreferrer" className={cls}>
      {dict.exams.docs} {link.title} ↗
    </a>
  ) : (
    <Link href={link.href} target="_blank" className={cls}>
      {dict.exams.study} {link.title} →
    </Link>
  );
}
