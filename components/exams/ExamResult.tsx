"use client";

import { useEffect, useState } from "react";
import { useDict } from "@/components/DictProvider";
import { Explanation, OptionList, StudyLink } from "@/components/exams/ExamParts";
import { Mascot } from "@/components/Mascot";
import { isRight } from "@/lib/exam-score";
import { PASS_MARK, type ExamRun } from "@/lib/exams";
import { fmt, plural } from "@/lib/i18n";
import { tones } from "@/lib/tones";
import type { Exam, ExamDomain, ExamQuestion } from "@/types/content";

const COUNT_MS = 1100;

/** Vai de 0 a 1 enquanto a nota conta. Com `animate` desligado ou `prefers-reduced-motion`, já começa em 1. */
function useCountUp(animate: boolean) {
  const [p, setP] = useState(() => (animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1));
  const counting = p < 1;
  useEffect(() => {
    if (!counting) return;
    const start = performance.now();
    let id = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, now - start) / COUNT_MS);
      setP(1 - (1 - t) ** 3); // desacelera no fim
      if (t < 1) id = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(id);
  }, [counting]);
  return p;
}

/** Nota, desempenho por domínio, o que estudar primeiro e a correção de cada questão. */
export function ExamResult({
  exam,
  domains,
  run,
  onRetryWrong,
  onRestart,
}: {
  exam: Exam;
  domains: ExamDomain[];
  run: ExamRun;
  onRetryWrong: (ids: string[]) => void;
  onRestart: () => void;
}) {
  const { dict } = useDict();
  const t = dict.exams;
  const questions = run.ids.map((id) => exam.questions.find((q) => q.id === id)!);
  const wrong = questions.filter((q) => !isRight(q, run.answers[q.id]));
  const [onlyWrong, setOnlyWrong] = useState(wrong.length > 0);
  // Só anima para quem acabou de terminar; ao reabrir o resultado, tudo já aparece pronto.
  const [fresh] = useState(() => Date.now() - (run.finishedAt ?? 0) < 2000);
  const progress = useCountUp(fresh);

  const total = questions.length;
  const correct = total - wrong.length;
  const pct = Math.round((correct / total) * 100);
  const passed = correct / total >= PASS_MARK;
  const partial = total !== exam.questions.length;
  const shown = onlyWrong ? wrong : questions;

  // Um link por conteúdo, começando pelo que teve mais erros.
  const study = new Map<string, { q: ExamQuestion; n: number }>();
  for (const q of wrong) study.set(q.link.href, { q, n: (study.get(q.link.href)?.n ?? 0) + 1 });
  const studyList = [...study.values()].sort((a, b) => b.n - a.n);

  return (
    <>
      <header className="flex flex-wrap items-center gap-5 rounded-[26px] bg-hero px-6 py-6">
        <Mascot mood={passed ? "proud" : "curious"} size={110} />
        <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-1.5">
          <p className="font-display text-sm font-extrabold">{partial ? fmt(t.partial, { title: exam.title }) : exam.title}</p>
          <h1 className="font-display text-[34px] font-extrabold leading-tight">
            <span className="sr-only">{fmt(t.score, { pct, n: correct, total })}</span>
            <span aria-hidden className="tabular-nums">
              {fmt(t.score, { pct: Math.round(pct * progress), n: Math.round(correct * progress), total })}
            </span>
          </h1>
          <p className="text-[15px] leading-relaxed">{partial ? (wrong.length ? t.partialMore : t.partialDone) : passed ? t.passed : t.failed}</p>
        </div>
      </header>

      <div className="flex flex-wrap gap-3">
        {wrong.length > 0 && (
          <button
            type="button"
            onClick={() => onRetryWrong(wrong.map((q) => q.id))}
            className="inline-flex min-h-12 items-center rounded-full bg-cta px-7 py-2 font-display font-extrabold text-on-cta"
          >
            {plural(wrong.length, t.retryOne, t.retryMany)}
          </button>
        )}
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex min-h-12 items-center rounded-full border-2 border-ink bg-surface px-6 py-2 font-display font-extrabold text-ink"
        >
          {t.restart}
        </button>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-[22px] font-extrabold">{t.byDomain}</h2>
        <ul className="flex flex-col gap-3" role="list">
          {domains.map((d, i) => {
            const list = questions.filter((q) => q.domain === d.slug);
            if (list.length === 0) return null;
            const ok = list.filter((q) => !wrong.includes(q)).length;
            return (
              <li key={d.slug} className="flex flex-col gap-1.5">
                <span className="flex justify-between gap-3 text-[15px]">
                  <strong>{d.name}</strong>
                  <span className="text-muted">{fmt(t.ofTotal, { n: ok, total: list.length })}</span>
                </span>
                <span aria-hidden className="h-2.5 overflow-hidden rounded-full bg-sunken">
                  <span
                    className={`block h-full rounded-full ${fresh ? "bar-fill" : ""}`}
                    style={{ width: `${(ok / list.length) * 100}%`, background: tones[d.tone].strong, animationDelay: `${i * 120}ms` }}
                  />
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {studyList.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-[22px] font-extrabold">{t.studyFirst}</h2>
          <ul className="flex flex-wrap gap-2.5" role="list">
            {studyList.map(({ q }) => (
              <li key={q.link.href} className="max-w-full">
                <StudyLink question={q} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-[22px] font-extrabold">{t.review}</h2>
          {wrong.length > 0 && (
            <div className="flex gap-1 rounded-full bg-sunken p-1">
              {[true, false].map((v) => (
                <button
                  key={String(v)}
                  type="button"
                  aria-pressed={onlyWrong === v}
                  onClick={() => setOnlyWrong(v)}
                  className={`min-h-11 rounded-full px-4 font-display text-[15px] font-extrabold ${onlyWrong === v ? "bg-surface text-ink" : "text-muted"}`}
                >
                  {v ? fmt(t.filterWrong, { n: wrong.length }) : fmt(t.filterAll, { n: total })}
                </button>
              ))}
            </div>
          )}
        </div>
        <ol className="flex flex-col gap-6" role="list">
          {shown.map((q) => {
            const picked = run.answers[q.id] ?? [];
            return (
              <li key={q.id} lang="pt-BR" className="flex flex-col gap-4 rounded-[26px] border-[1.5px] border-line px-5 py-5 sm:px-6">
                <p className="font-display text-sm font-extrabold text-muted">
                  {fmt(dict.concept.quiz.number, { n: questions.indexOf(q) + 1, total })} · {q.service}
                </p>
                <p className="text-[17px] font-semibold leading-relaxed">{q.question}</p>
                {picked.length < q.picks && <p className="text-[15px] font-bold text-bad">{picked.length === 0 ? t.blank : t.incomplete}</p>}
                <OptionList question={q} picked={picked} reveal />
                <Explanation question={q} right={!wrong.includes(q)} />
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}
