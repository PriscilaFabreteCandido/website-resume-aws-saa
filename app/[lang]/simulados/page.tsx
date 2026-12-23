import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExamList } from "@/components/exams/ExamList";
import { Mascot } from "@/components/Mascot";
import { getExams } from "@/lib/exam-content";
import { getDictionary, isLocale } from "@/lib/i18n";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang } = await params;
  return { title: getDictionary(isLocale(lang) ? lang : "pt").exams.title };
}

export default async function ExamsPage({ params }: { params: Params }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang).exams;
  const exams = getExams(lang).map((e) => ({ slug: e.slug, title: e.title, focus: e.focus, total: e.questions.length }));

  return (
    <main className="mx-auto flex max-w-[860px] flex-col gap-8 px-5 pb-16 pt-8 sm:px-10">
      <header className="flex items-center gap-5">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h1 className="font-display text-[34px] font-extrabold leading-tight">{t.title}</h1>
          <p className="text-[17px] text-muted">{t.intro}</p>
        </div>
        <div className="hidden shrink-0 sm:block">
          <Mascot mood="curious" size={130} />
        </div>
      </header>
      <ExamList exams={exams} />
      <p className="rounded-[22px] bg-lilac-soft px-5 py-4 text-[15px] leading-relaxed">{t.tip}</p>
      {lang === "en" && <p className="text-sm text-muted">{t.onlyPt}</p>}
    </main>
  );
}
