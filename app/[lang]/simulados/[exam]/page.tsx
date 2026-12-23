import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExamRunner } from "@/components/exams/ExamRunner";
import { examSlugs, getExam, getExamDomains } from "@/lib/exam-content";
import { getDictionary, isLocale } from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return examSlugs().map((exam) => ({ exam }));
}

type Params = Promise<{ lang: string; exam: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, exam } = await params;
  if (!isLocale(lang) || !examSlugs().includes(exam)) return {};
  return { title: getExam(lang, exam).title };
}

export default async function ExamPage({ params }: { params: Params }) {
  const { lang, exam } = await params;
  if (!isLocale(lang) || !examSlugs().includes(exam)) notFound();
  return (
    <main className="mx-auto max-w-[760px] px-5 pb-16 pt-6 sm:px-8">
      <ExamRunner exam={getExam(lang, exam)} domains={getExamDomains(lang)} />
      {lang === "en" && <p className="mt-8 text-sm text-muted">{getDictionary(lang).exams.onlyPt}</p>}
    </main>
  );
}
