"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useDict } from "@/components/DictProvider";
import { Explanation, OptionList } from "@/components/exams/ExamParts";
import { ExamResult } from "@/components/exams/ExamResult";
import { ChevronLeft, ClockIcon } from "@/components/icons";
import { confetti, react } from "@/lib/celebrate";
import { isRight } from "@/lib/exam-score";
import { MINUTES_PER_QUESTION, updateExam, useExams, type ExamMode, type ExamRun } from "@/lib/exams";
import { fmt, href, plural } from "@/lib/i18n";
import type { Exam, ExamDomain } from "@/types/content";

const primary =
  "inline-flex min-h-12 items-center justify-center rounded-full bg-cta px-7 py-2 font-display font-extrabold text-on-cta disabled:cursor-not-allowed disabled:opacity-45";
const secondary =
  "inline-flex min-h-12 items-center justify-center rounded-full border-2 border-ink bg-surface px-6 py-2 font-display font-extrabold text-ink disabled:cursor-not-allowed disabled:opacity-35";

/** Escolha do modo → questões → resultado. O estado fica salvo, então dá para parar e voltar. */
export function ExamRunner({ exam, domains }: { exam: Exam; domains: ExamDomain[] }) {
  const { lang, dict } = useDict();
  const saved = useExams()[exam.slug]?.run;
  // Se o conteúdo mudou e uma questão saiu do simulado, a rodada antiga não vale mais.
  const run = saved?.ids.every((id) => exam.questions.some((q) => q.id === id)) ? saved : undefined;

  function start(mode: ExamMode, ids = exam.questions.map((q) => q.id)) {
    updateExam(exam.slug, (r) => ({ ...r, run: { mode, ids, answers: {}, checked: [], index: 0, startedAt: Date.now() } }));
    window.scrollTo({ top: 0 });
  }

  function leave() {
    updateExam(exam.slug, (r) => ({ ...r, run: undefined }));
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="flex flex-col gap-6">
      <Link
        href={href(lang, "/simulados/")}
        className="inline-flex min-h-11 items-center gap-1 self-start font-display text-[15px] font-extrabold text-accent no-underline"
      >
        <ChevronLeft size={18} />
        {dict.exams.all}
      </Link>
      {!run ? (
        <Intro exam={exam} domains={domains} onStart={start} />
      ) : run.finishedAt ? (
        <ExamResult exam={exam} domains={domains} run={run} onRetryWrong={(ids) => start("treino", ids)} onRestart={leave} />
      ) : (
        <Running key={run.startedAt} exam={exam} run={run} onLeave={leave} />
      )}
    </div>
  );
}

function Intro({ exam, domains, onStart }: { exam: Exam; domains: ExamDomain[]; onStart: (mode: ExamMode) => void }) {
  const { dict } = useDict();
  const t = dict.exams;
  const total = exam.questions.length;
  const modes = [
    { mode: "treino" as const, title: t.train, text: t.trainText, bg: "bg-accent-soft" },
    { mode: "prova" as const, title: t.exam, text: fmt(t.examText, { min: total * MINUTES_PER_QUESTION }), bg: "bg-yellow-soft" },
  ];
  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-[34px] font-extrabold leading-tight">{exam.title}</h1>
        <p className="text-[17px] text-muted">{exam.focus}</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        {modes.map((m) => (
          <section key={m.mode} className={`flex flex-col gap-3 rounded-[26px] px-6 py-6 ${m.bg}`}>
            <h2 className="font-display text-xl font-extrabold">{m.title}</h2>
            <p className="flex-1 text-[15px] leading-relaxed">{m.text}</p>
            <button type="button" onClick={() => onStart(m.mode)} className={`${primary} self-start`}>
              {fmt(t.startMode, { mode: m.title.toLowerCase() })}
            </button>
          </section>
        ))}
      </div>
      <section className="flex flex-col gap-2 text-[15px]">
        <h2 className="font-display text-lg font-extrabold">{fmt(t.split, { n: total })}</h2>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-muted" role="list">
          {domains.map((d) => (
            <li key={d.slug}>
              {d.name}: <strong className="text-ink">{exam.questions.filter((q) => q.domain === d.slug).length}</strong> ({fmt(t.weight, { n: d.weight })})
            </li>
          ))}
        </ul>
        <p className="text-muted">{t.realExam}</p>
      </section>
    </>
  );
}

function Running({ exam, run, onLeave }: { exam: Exam; run: ExamRun; onLeave: () => void }) {
  const { dict } = useDict();
  const t = dict.exams;
  const [asking, setAsking] = useState<"finish" | "leave" | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const options = useRef<HTMLDivElement>(null);

  const byId = (id: string) => exam.questions.find((x) => x.id === id)!;
  const total = run.ids.length;
  const index = Math.min(Math.max(run.index, 0), total - 1);
  const q = byId(run.ids[index]);
  const picked = run.answers[q.id] ?? [];
  const checked = run.mode === "treino" && run.checked.includes(q.id);
  const isAnswered = (id: string) => (run.mode === "treino" ? run.checked.includes(id) : (run.answers[id] ?? []).length === byId(id).picks);
  const answered = run.ids.filter(isAnswered).length;
  const isLast = index === total - 1;

  function patch(fn: (r: ExamRun) => ExamRun) {
    updateExam(exam.slug, (rec) => (rec.run && !rec.run.finishedAt ? { ...rec, run: fn(rec.run) } : rec));
  }

  function toggle(i: number) {
    patch((r) => {
      const cur = r.answers[q.id] ?? [];
      const next = q.picks === 1 ? [i] : cur.includes(i) ? cur.filter((x) => x !== i) : cur.length < q.picks ? [...cur, i] : cur;
      return { ...r, answers: { ...r.answers, [q.id]: next } };
    });
  }

  function go(i: number) {
    patch((r) => ({ ...r, index: i }));
    top.current?.scrollIntoView({ block: "start" });
    heading.current?.focus({ preventScroll: true });
  }

  /** No treino: mostra a certa e faz as alternativas marcadas reagirem. */
  function check() {
    patch((r) => ({ ...r, checked: r.checked.includes(q.id) ? r.checked : [...r.checked, q.id] }));
    const buttons = options.current?.querySelectorAll("button") ?? [];
    picked.forEach((i) => buttons[i] && react(buttons[i], Boolean(q.options[i]?.correct)));
  }

  /** Fecha a rodada. A nota só conta para o simulado completo, não para o treino das erradas. */
  function finish() {
    let perfect = false;
    updateExam(exam.slug, (rec) => {
      if (!rec.run || rec.run.finishedAt) return rec;
      // No treino, marcar sem clicar em Responder não conta como resposta.
      const { mode, checked: done, answers } = rec.run;
      const final = mode === "treino" ? Object.fromEntries(Object.entries(answers).filter(([id]) => done.includes(id))) : answers;
      const closed: ExamRun = { ...rec.run, answers: final, finishedAt: Date.now() };
      if (closed.ids.length !== exam.questions.length) return { ...rec, run: closed };
      const correct = exam.questions.filter((x) => isRight(x, final[x.id])).length;
      perfect = correct === closed.ids.length;
      return { run: closed, last: { correct, total: closed.ids.length }, best: Math.max(rec.best ?? 0, correct / closed.ids.length) };
    });
    window.scrollTo({ top: 0 });
    if (perfect) confetti();
  }

  function askFinish() {
    if (answered < total) setAsking("finish");
    else finish();
  }

  return (
    <div ref={top} className="flex scroll-mt-4 flex-col gap-5">
      <div className="flex flex-col gap-3">
        <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h1 ref={heading} tabIndex={-1} className="font-display text-xl font-extrabold outline-none">
            <span className="sr-only">{exam.title}. </span>
            {fmt(dict.concept.quiz.number, { n: index + 1, total })}
          </h1>
          {run.mode === "prova" && <Timer endsAt={run.startedAt + total * MINUTES_PER_QUESTION * 60_000} onEnd={finish} />}
        </div>
        <div aria-hidden className="h-2.5 overflow-hidden rounded-full bg-sunken">
          <div className="h-full rounded-full bg-ok transition-[width] motion-reduce:transition-none" style={{ width: `${(answered / total) * 100}%` }} />
        </div>
      </div>

      <section lang="pt-BR" className="flex flex-col gap-4">
        <p className="text-[18px] font-semibold leading-relaxed">{q.question}</p>
        {q.picks > 1 && (
          <p className="self-start rounded-full bg-warn-soft px-3.5 py-1 font-display text-sm font-extrabold text-warn">{fmt(t.pickN, { n: q.picks })}</p>
        )}
        <div ref={options}>
          <OptionList question={q} picked={picked} reveal={checked} onPick={toggle} />
        </div>
        <div aria-live="polite">{checked && <Explanation question={q} right={isRight(q, picked)} />}</div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={secondary} disabled={index === 0} onClick={() => go(index - 1)}>
          {t.prev}
        </button>
        {run.mode === "treino" && !checked ? (
          <button
            type="button"
            className={`${primary} flex-1 sm:flex-none`}
            disabled={picked.length !== q.picks}
            onClick={check}
          >
            {t.answer}
          </button>
        ) : isLast ? (
          <button type="button" className={`${primary} flex-1 sm:flex-none`} onClick={askFinish}>
            {t.seeResult}
          </button>
        ) : (
          <button type="button" className={`${primary} flex-1 sm:flex-none`} onClick={() => go(index + 1)}>
            {t.next}
          </button>
        )}
      </div>

      <nav aria-label={t.map} className="flex flex-col gap-3 border-t-[1.5px] border-line pt-5">
        <p className="text-[15px] text-muted">{fmt(dict.concept.quiz.progress, { n: answered, total })}</p>
        <ol className="flex flex-wrap gap-2" role="list">
          {run.ids.map((id, i) => {
            const done = isAnswered(id);
            const good = done && run.mode === "treino" && isRight(byId(id), run.answers[id]);
            const look = !done ? "bg-sunken text-ink" : run.mode === "prova" ? "bg-accent-soft text-ink" : good ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad";
            const status = !done ? t.notAnswered : run.mode === "prova" ? t.answered : good ? dict.concept.quiz.right : dict.concept.quiz.wrong;
            return (
              <li key={id}>
                <button
                  type="button"
                  aria-current={i === index ? "step" : undefined}
                  aria-label={`${i + 1}: ${status}`}
                  onClick={() => go(i)}
                  className={`grid size-11 place-items-center rounded-full border-2 font-display text-[15px] font-extrabold ${look} ${i === index ? "border-ink" : "border-transparent"}`}
                >
                  {i + 1}
                </button>
              </li>
            );
          })}
        </ol>
        <div className="flex flex-wrap gap-x-6">
          <button type="button" onClick={askFinish} className="min-h-11 font-display text-[15px] font-extrabold text-accent">
            {t.finish}
          </button>
          <button
            type="button"
            onClick={() => setAsking("leave")}
            className="min-h-11 font-display text-[15px] font-extrabold text-muted"
          >
            {t.leave}
          </button>
        </div>
      </nav>

      <ConfirmDialog
        open={asking === "finish"}
        title={t.finishTitle}
        text={plural(total - answered, t.confirmOne, t.confirmMany)}
        confirmLabel={t.finishYes}
        cancelLabel={t.keepGoing}
        onCancel={() => setAsking(null)}
        onConfirm={finish}
      />
      <ConfirmDialog
        open={asking === "leave"}
        title={t.leaveTitle}
        text={t.confirmLeave}
        confirmLabel={t.leaveYes}
        cancelLabel={t.keepGoing}
        onCancel={() => setAsking(null)}
        onConfirm={onLeave}
      />
    </div>
  );
}

/** Relógio da prova. Continua contando se a página fechar, como na prova real. */
function Timer({ endsAt, onEnd }: { endsAt: number; onEnd: () => void }) {
  const { dict } = useDict();
  const [now, setNow] = useState(() => Date.now());
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    const id = window.setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= endsAt) end.current();
    }, 1000);
    return () => window.clearInterval(id);
  }, [endsAt]);

  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  return (
    <span
      role="timer"
      aria-label={fmt(dict.exams.timeLeft, { t: clock })}
      className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-display font-extrabold tabular-nums ${left < 300 ? "bg-bad-soft text-bad" : "bg-sunken"}`}
    >
      <ClockIcon size={17} />
      {clock}
    </span>
  );
}
