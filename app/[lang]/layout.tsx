import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DictProvider } from "@/components/DictProvider";
import { AppShell } from "@/components/layout/AppShell";
import { getFlashcards, getNavTree, getSearchIndex } from "@/lib/content";
import { getDictionary, isLocale, locales } from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const dict = getDictionary(isLocale(lang) ? lang : "pt");
  return {
    title: { default: dict.meta.title, template: `%s · ${dict.meta.title}` },
    description: dict.meta.description,
  };
}

export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);

  return (
    <DictProvider lang={lang} dict={dict}>
      <AppShell
        nav={getNavTree(lang)}
        search={getSearchIndex(lang)}
        cardKeys={getFlashcards(lang).map((c) => c.key)}
      >
        {children}
      </AppShell>
    </DictProvider>
  );
}
