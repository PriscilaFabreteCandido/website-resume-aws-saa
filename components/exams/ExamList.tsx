"use client";

import Link from "next/link";
import { useDict } from "@/components/DictProvider";
import { MINUTES_PER_QUESTION, PASS_MARK, useExams } from "@/lib/exams";
import { fmt, href } from "@/lib/i18n";

/** Lista de simulados, com a última nota e o aviso de prova em andamento. */
export function ExamList({ exams }: { exams: { slug: string; title: string; focus: string; total: number }[] }) {
  const { lang, dict } = useDict();
  const t = dict.exams;
  const state = useExams();

  return (
    <ul className="flex flex-col gap-4" role="list">
      {exams.map((e) => {
        const rec = state[e.slug];
        const running = rec?.run && !rec.run.finishedAt;
        const pct = rec?.last ? Math.round((rec.last.correct / rec.last.total) * 100) : null;
        const passed = rec?.last ? rec.last.correct / rec.last.total >= PASS_MARK : false;
        return (
          <li key={e.slug}>
            <Link
              href={href(lang, `/simulados/${e.slug}/`)}
              className="flex flex-wrap items-center gap-x-5 gap-y-4 rounded-[26px] border-[1.5px] border-line bg-surface px-5 py-5 text-ink no-underline transition-colors hover:border-ink sm:px-6"
            >
              <span className="flex min-w-0 flex-[1_1_260px] flex-col gap-1.5">
                <span className="font-display text-[22px] font-extrabold">{e.title}</span>
                <span className="text-[15px] text-muted">{e.focus}</span>
                <span className="text-sm text-muted">{fmt(t.meta, { n: e.total, min: e.total * MINUTES_PER_QUESTION })}</span>
                {pct !== null && (
                  <span className={`mt-1 self-start rounded-full px-3 py-1 font-display text-[13px] font-extrabold ${passed ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn"}`}>
                    {fmt(t.lastScore, { pct, best: Math.round((rec?.best ?? 0) * 100) })}
                  </span>
                )}
              </span>
              <span className="inline-flex h-12 items-center rounded-full bg-cta px-6 font-display font-extrabold text-on-cta">
                {running ? t.resume : pct !== null ? t.open : t.start}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
