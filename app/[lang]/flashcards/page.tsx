import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FlashcardSession, type DeckOption } from "@/components/flashcards/FlashcardSession";
import { getConcepts, getFlashcards, getFlashcardThemes, getTracks } from "@/lib/content";
import { getDictionary, isLocale } from "@/lib/i18n";

export const metadata: Metadata = { title: "Flashcards" };

export default async function FlashcardsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const cards = getFlashcards(lang);

  const groups: DeckOption[] = getTracks().flatMap((t) =>
    t.groups.map((g) => ({
      value: `${t.slug}/${g.slug}`,
      label: `${t.kind === "cert" ? `${g.order} · ` : ""}${g.name[lang]}`,
      section: t.name[lang],
    })),
  );
  const concepts: DeckOption[] = getConcepts(lang)
    .filter((c) => c.cardCount > 0)
    .map((c) => ({ value: c.key, label: c.title }));

  return (
    <main className="px-5 pb-6 pt-4 md:pb-14 md:pt-8">
      <h1 className="sr-only">{dict.cards.title}</h1>
      {/* useSearchParams precisa de Suspense no export estático. */}
      <Suspense fallback={<div className="mx-auto h-[420px] max-w-[760px] rounded-3xl bg-sunken" />}>
        <FlashcardSession cards={cards} groups={groups} concepts={concepts} themes={getFlashcardThemes(lang)} />
      </Suspense>
    </main>
  );
}
