"use client";

import { useState } from "react";
import { useDict } from "@/components/DictProvider";
import { confetti, react } from "@/lib/celebrate";
import { fmt } from "@/lib/i18n";
import type { QuizQuestion } from "@/types/content";

const LETTERS = "ABCDEFGH";

/**
 * Questões de múltipla escolha no estilo da prova, no fim da página do conceito.
 * Escolheu uma alternativa: a questão trava, mostra a certa e o porquê de cada alternativa.
 * Não salva nada: é um teste rápido depois da leitura.
 */
export function Quiz({ questions }: { questions: QuizQuestion[] }) {
  const { dict } = useDict();
  const t = dict.concept.quiz;
  const [chosen, setChosen] = useState<Record<string, number>>({});
  const [round, setRound] = useState(0);

  const answered = questions.filter((q) => chosen[q.id] !== undefined).length;
  const correct = questions.filter((q) => chosen[q.id] === q.answer).length;
  const done = answered === questions.length;

  function choose(q: QuizQuestion, option: number, button: Element) {
    const next = { ...chosen, [q.id]: option };
    setChosen(next);
    react(button, option === q.answer);
    if (questions.every((x) => next[x.id] === x.answer)) confetti();
  }

  function restart() {
    setChosen({});
    setRound((r) => r + 1);
    document.getElementById("questoes")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <section id="questoes" aria-labelledby="h-quiz" className="flex scroll-mt-6 flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 id="h-quiz" className="font-display text-[26px] font-extrabold">
          {t.title}
        </h2>
        <p className="text-[15px] text-muted">{t.hint}</p>
      </div>

      <ol key={round} className="flex flex-col gap-6">
        {questions.map((q, qi) => {
          const pick = chosen[q.id];
          const locked = pick !== undefined;
          const right = pick === q.answer;
          return (
            <li key={q.id} className="flex flex-col gap-4 rounded-[26px] border-[1.5px] border-line px-5 py-5 sm:px-6">
              <div className="flex items-start justify-between gap-3">
                <p className="font-display text-xs font-extrabold uppercase tracking-[0.12em] text-muted">
                  {fmt(t.number, { n: qi + 1, total: questions.length })}
                </p>
                {locked && (
                  <span className={`rounded-full px-3 py-0.5 font-display text-xs font-extrabold ${right ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"}`}>
                    {right ? t.right : t.wrong}
                  </span>
                )}
              </div>
              <p className="text-[17px] font-semibold leading-relaxed">{q.question}</p>
              <ul className="flex flex-col gap-2.5" role="list">
                {q.options.map((o, oi) => {
                  const isAnswer = oi === q.answer;
                  const isPick = oi === pick;
                  const look = !locked
                    ? "border-line bg-surface hover:border-ink"
                    : isAnswer
                      ? "border-ok bg-ok-soft"
                      : isPick
                        ? "border-bad bg-bad-soft"
                        : "border-line bg-surface opacity-80";
                  return (
                    <li key={oi}>
                      <button
                        type="button"
                        disabled={locked}
                        aria-pressed={isPick}
                        onClick={(e) => choose(q, oi, e.currentTarget)}
                        className={`flex min-h-[48px] w-full items-start gap-3 rounded-2xl border-[1.5px] px-4 py-3 text-left transition-colors disabled:cursor-default ${look}`}
                      >
                        <span
                          aria-hidden
                          className={`grid size-7 shrink-0 place-items-center rounded-full font-display text-sm font-extrabold ${
                            locked && isAnswer ? "bg-ok text-surface" : locked && isPick ? "bg-bad text-surface" : "bg-sunken text-ink"
                          }`}
                        >
                          {locked && isAnswer ? "✓" : locked && isPick ? "✕" : LETTERS[oi]}
                        </span>
                        <span className="flex flex-col gap-1.5 pt-0.5">
                          <span className="leading-snug">{o.text}</span>
                          {locked && o.why && (
                            <span className={`text-[14px] leading-snug ${isAnswer ? "text-ok" : "text-muted"}`}>
                              <strong className="font-bold">{isAnswer ? t.whyRight : t.whyWrong}</strong> {o.why}
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ol>

      <div aria-live="polite" className="flex flex-wrap items-center justify-between gap-4 rounded-[26px] bg-hero px-6 py-5">
        <p className="font-display text-lg font-extrabold">
          {done ? fmt(t.score, { n: correct, total: questions.length }) : fmt(t.progress, { n: answered, total: questions.length })}
        </p>
        {answered > 0 && (
          <button type="button" onClick={restart} className="inline-flex h-12 items-center rounded-full border-2 border-ink bg-surface px-6 font-display font-extrabold text-ink">
            {t.retry}
          </button>
        )}
      </div>
    </section>
  );
}
